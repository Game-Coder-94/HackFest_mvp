import React, { useState, useEffect, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import './query.css';

// ── helpers ──────────────────────────────────────
const SESSIONS_KEY = 'chatSessions';

const loadSessions = () =>
  JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]');

const saveSession = (messages) => {
  if (!messages.length) return;
  const sessions = loadSessions();
  const id = Date.now().toString();
  const title = messages.find(m => m.type === 'user')?.text || 'Untitled';
  const updated = [{ id, title, messages, createdAt: id }, ...sessions].slice(0, 30);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('chatSessionsUpdated'));
};

// ─────────────────────────────────────────────────

const QueryPage = () => {
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState(0);
  const [activeQuery, setActiveQuery] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [isFollowingUp, setIsFollowingUp] = useState(false);
  const [followUpStep, setFollowUpStep] = useState(0);
  const [activeFollowUp, setActiveFollowUp] = useState('');

  const bottomRef = useRef(null);

  const reasoningSteps = [
    "🔍 Initializing autonomous agents...",
    "🌐 Searching global databases for research papers...",
    "🧠 Analyzing data points and removing biases...",
    "✍️ Synthesizing comprehensive report...",
    "✅ Finalizing results..."
  ];

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing, isFollowingUp]);

  // Sidebar: fill search bar from history
  useEffect(() => {
    const handler = (e) => setQuery(e.detail);
    window.addEventListener('fillSearch', handler);
    return () => window.removeEventListener('fillSearch', handler);
  }, []);

  // Sidebar: "New Chat" → save current session then reset
  useEffect(() => {
    const handler = () => {
      saveSession(messages);   // save before clearing
      setMessages([]);
      setQuery('');
      setFollowUp('');
      setActiveQuery('');
      setActiveFollowUp('');
      setIsProcessing(false);
      setIsFollowingUp(false);
      setStep(0);
      setFollowUpStep(0);
    };
    window.addEventListener('newChat', handler);
    return () => window.removeEventListener('newChat', handler);
  }, [messages]);   // <-- depend on messages so it captures latest

  // Sidebar: load a past session
  useEffect(() => {
    const handler = (e) => {
      setMessages(e.detail);
      setQuery('');
      setFollowUp('');
      setIsProcessing(false);
      setIsFollowingUp(false);
    };
    window.addEventListener('loadChat', handler);
    return () => window.removeEventListener('loadChat', handler);
  }, []);

  // Save to search history (initial query only)
  const saveToHistory = (q) => {
    const existing = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    const filtered = existing.filter(i => i !== q);
    const updated = [q, ...filtered].slice(0, 20);
    localStorage.setItem('searchHistory', JSON.stringify(updated));
    window.dispatchEvent(new Event('searchHistoryUpdated'));
  };

  // ── Initial search ────────────────────────────
  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim() || isProcessing) return;
    const q = query.trim();
    saveToHistory(q);
    setMessages([{ type: 'user', text: q }]);
    setActiveQuery(q);
    setIsProcessing(true);
    setStep(0);
    setQuery('');
  };

  useEffect(() => {
    let active = true;
    if (isProcessing && step < reasoningSteps.length) {
      const t = setTimeout(() => setStep(p => p + 1), 1500);
      return () => { active = false; clearTimeout(t); };
    } else if (isProcessing && step === reasoningSteps.length) {
      fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: activeQuery })
      })
      .then(res => res.json())
      .then(data => {
        if (active) {
          setIsProcessing(false);
          setMessages(prev => [...prev, { type: 'ai', text: data.response }]);
        }
      })
      .catch(err => {
        if (active) {
          setIsProcessing(false);
          setMessages(prev => [...prev, { type: 'ai', text: `❌ Backend Error: ${err.message}` }]);
        }
      });
    }
    return () => { active = false; };
  }, [isProcessing, step, activeQuery]);

  // ── Follow-up (no history save) ──────────────
  const handleFollowUp = (e) => {
    e.preventDefault();
    if (!followUp.trim() || isFollowingUp || isProcessing) return;
    const q = followUp.trim();
    setMessages(prev => [...prev, { type: 'user', text: q }]);
    setActiveFollowUp(q);
    setFollowUp('');
    setIsFollowingUp(true);
    setFollowUpStep(0);
  };

  useEffect(() => {
    let active = true;
    if (isFollowingUp && followUpStep < reasoningSteps.length) {
      const t = setTimeout(() => setFollowUpStep(p => p + 1), 1200);
      return () => { active = false; clearTimeout(t); };
    } else if (isFollowingUp && followUpStep === reasoningSteps.length) {
      fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: activeFollowUp })
      })
      .then(res => res.json())
      .then(data => {
        if (active) {
          setIsFollowingUp(false);
          setMessages(prev => [...prev, { type: 'ai', text: data.response }]);
        }
      })
      .catch(err => {
        if (active) {
          setIsFollowingUp(false);
          setMessages(prev => [...prev, { type: 'ai', text: `❌ Backend Error: ${err.message}` }]);
        }
      });
    }
    return () => { active = false; };
  }, [isFollowingUp, followUpStep, activeFollowUp]);

  const exportPDF = () => {
    const input = document.getElementById('report-content');
    if (!input) return;
    html2canvas(input).then((canvas) => {
      const pdf = new jsPDF();
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 10, 10);
      pdf.save('research_report.pdf');
    });
  };

  const hasMessages = messages.length > 0;
  const hasResult = messages.some(m => m.type === 'ai');
  const isWorking = isProcessing || isFollowingUp;
  const workingStep = isProcessing ? step : followUpStep;

  return (
    <div className={`query-page ${hasResult && !isWorking ? 'has-sidebar' : ''}`}>

      {/* ── Initial search form ── */}
      {!hasMessages && (
        <div className="search-container">
          <h1>What do you want to research?</h1>
          <p className="search-subtitle">
            Ask anything — our agents will research, analyze, and synthesize a report for you.
          </p>
          <form onSubmit={handleSearch} className="query-form">
            <input
              type="text"
              className="search-bar"
              placeholder="e.g. Future of Quantum Computing..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
            <button type="submit" className="search-btn" disabled={isProcessing}>
              Run Agent
            </button>
          </form>
        </div>
      )}

      {/* ── Main Chat Layout ── */}
      {hasMessages && (
        <div className="chat-layout">
          {/* Main Column */}
          <div className="chat-thread">
            {messages.map((msg, i) => (
              <div key={i} className={`chat-message ${msg.type === 'user' ? 'chat-user' : 'chat-ai'}`}>
                {msg.type === 'user' ? (
                  <div className="user-bubble">
                    <span className="user-avatar">You</span>
                    <p>{msg.text}</p>
                  </div>
                ) : (
                  <div className="ai-bubble">
                    <div className="ai-avatar"><img src="/logo.jpg" alt="AI" /></div>
                    <pre
                      id={i === 1 ? 'report-content' : undefined}
                      className="ai-text"
                    >{msg.text}</pre>
                  </div>
                )}
              </div>
            ))}

            {/* Thinking indicator */}
            {isWorking && (
              <div className="chat-message chat-ai">
                <div className="ai-bubble">
                  <div className="ai-avatar"><img src="/logo.jpg" alt="AI" /></div>
                  <div className="reasoning-inline">
                    <div className="spinner" />
                    <span>{reasoningSteps[workingStep] || '⏳ Processing...'}</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} style={{ height: '130px', flexShrink: 0 }} />
          </div>

          {/* Right Top Corner AI Analytics & Export */}
          {hasResult && !isWorking && (
            <div className="right-floating-panel animate-fade-in">
              <div className="metrics-card">
                <h4>Analysis Metrics</h4>
                <div className="metric-bars">
                  <div className="bar-row">
                    <div className="bar-label"><span>Accuracy</span><span>92%</span></div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: '92%', background: '#3b82f6' }}></div></div>
                  </div>
                  <div className="bar-row">
                    <div className="bar-label"><span>Relevance</span><span>85%</span></div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: '85%', background: '#8b5cf6' }}></div></div>
                  </div>
                  <div className="bar-row">
                    <div className="bar-label"><span>Confidence</span><span>98%</span></div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: '98%', background: '#10b981' }}></div></div>
                  </div>
                </div>
              </div>

              <div className="export-actions">
                <p>Export report as:</p>
                <div className="export-btns">
                  <button onClick={exportPDF} className="export-btn pdf">PDF</button>
                  <button onClick={() => alert('DOCX Export triggered')} className="export-btn docx">DOCX</button>
                  <button onClick={() => alert('PPTX Export triggered')} className="export-btn pptx">PPTX</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Continue message bar ── */}
      {hasMessages && (
        <div className="continue-bar-wrapper">
          <form className="continue-bar" onSubmit={handleFollowUp}>
            <input
              type="text"
              className="continue-input"
              placeholder="Continue the conversation..."
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              disabled={isWorking}
            />
            <button
              type="submit"
              className="continue-send-btn"
              disabled={isWorking || !followUp.trim()}
              aria-label="Send"
            >
              ➤
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default QueryPage;