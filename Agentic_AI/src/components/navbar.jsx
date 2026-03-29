import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const SESSIONS_KEY = 'chatSessions';
const HISTORY_KEY = 'searchHistory';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [chatSessions, setChatSessions] = useState([]);

  // ── Load data ─────────────────────────────────
  const loadHistory = () => setSearchHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'));
  const loadSessions = () => setChatSessions(JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]'));

  useEffect(() => {
    loadHistory();
    loadSessions();
    window.addEventListener('searchHistoryUpdated', loadHistory);
    window.addEventListener('chatSessionsUpdated', loadSessions);
    return () => {
      window.removeEventListener('searchHistoryUpdated', loadHistory);
      window.removeEventListener('chatSessionsUpdated', loadSessions);
    };
  }, []);

  // Refresh when sidebar opens
  useEffect(() => {
    if (sidebarOpen) { loadHistory(); loadSessions(); }
  }, [sidebarOpen]);

  // ── Hide on auth pages ─────────────────────────
  const hideNavbar = ['/login', '/', '/signup'].includes(location.pathname);
  if (hideNavbar) return null;

  const toggleSidebar = () => setSidebarOpen(p => !p);
  const closeSidebar = () => setSidebarOpen(false);

  // ── Handlers ──────────────────────────────────
  const handleNewChat = () => {
    window.dispatchEvent(new Event('newChat'));
    navigate('/query');
    closeSidebar();
  };

  const handleLoadSession = (session) => {
    navigate('/query');
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('loadChat', { detail: session.messages }));
    }, 80);
    closeSidebar();
  };

  const handleDeleteSession = (e, id) => {
    e.stopPropagation();
    const updated = chatSessions.filter(s => s.id !== id);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
    setChatSessions(updated);
  };

  const handleHistoryClick = (item) => {
    navigate('/query');
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('fillSearch', { detail: item }));
    }, 80);
    closeSidebar();
  };

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY);
    setSearchHistory([]);
  };

  const clearSessions = () => {
    localStorage.removeItem(SESSIONS_KEY);
    setChatSessions([]);
  };

  return (
    <>
      {/* ── NAVBAR ─────────────────────────────── */}
      <nav className="navbar">
        <div className="nav-left">
          <button className="hamburger-btn" onClick={toggleSidebar} aria-label="Toggle menu">
            <span className="ham-line" />
            <span className="ham-line" />
            <span className="ham-line" />
          </button>
          <div className="nav-logo" onClick={() => { navigate('/launchpad'); closeSidebar(); }}>
            <img src="/logo.jpg" alt="AgenticAI Logo" className="logo-icon" />
            <span className="logo-text">AgenticAI</span>
          </div>
        </div>

        <div className="nav-menu">
          <Link to="/launchpad" className={location.pathname === '/launchpad' ? 'nav-link active' : 'nav-link'}>Home</Link>
          <Link to="/query" className={location.pathname === '/query' ? 'nav-link active' : 'nav-link'}>Research</Link>
          <button className="logout-button" onClick={() => navigate('/login')}>Logout</button>
        </div>
      </nav>

      {/* ── OVERLAY ────────────────────────────── */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      {/* ── SIDEBAR ────────────────────────────── */}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>

        {/* Header */}
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <img src="/logo.jpg" alt="AgenticAI Logo" className="logo-icon" />
            <span className="logo-text">AgenticAI</span>
          </div>
          <button className="sidebar-close-btn" onClick={closeSidebar} aria-label="Close">✕</button>
        </div>

        {/* New Chat + Nav */}
        <nav className="sidebar-nav">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <span className="sidebar-link-icon">✏️</span>
            New Chat
          </button>

          <div className="sidebar-divider" />

          <Link to="/launchpad" className={`sidebar-link ${location.pathname === '/launchpad' ? 'active' : ''}`} onClick={closeSidebar}>
            <span className="sidebar-link-icon">🏠</span>Home
          </Link>
          <Link to="/query" className={`sidebar-link ${location.pathname === '/query' ? 'active' : ''}`} onClick={closeSidebar}>
            <span className="sidebar-link-icon">🔍</span>Research
          </Link>
        </nav>

        {/* ── Recent Chats ──────────────────────── */}
        <div className="sidebar-history">
          <div className="sidebar-history-header">
            <span className="sidebar-section-title">Recent Chats</span>
            {chatSessions.length > 0 && (
              <button className="clear-history-btn" onClick={clearSessions}>Clear</button>
            )}
          </div>

          {chatSessions.length === 0 ? (
            <p className="history-empty">No saved chats yet.<br />Start a chat and click New Chat to save it.</p>
          ) : (
            <ul className="history-list">
              {chatSessions.map((session) => (
                <li key={session.id}>
                  <button
                    className="history-item"
                    onClick={() => handleLoadSession(session)}
                    title={session.title}
                  >
                    <span className="history-icon">💬</span>
                    <span className="history-text">{session.title}</span>
                    <span
                      className="session-delete-btn"
                      role="button"
                      title="Delete"
                      onClick={(e) => handleDeleteSession(e, session.id)}
                    >×</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ── Search History ────────────────────── */}
        <div className="sidebar-history sidebar-history-secondary">
          <div className="sidebar-history-header">
            <span className="sidebar-section-title">Search History</span>
            {searchHistory.length > 0 && (
              <button className="clear-history-btn" onClick={clearHistory}>Clear</button>
            )}
          </div>

          {searchHistory.length === 0 ? (
            <p className="history-empty">No searches yet.</p>
          ) : (
            <ul className="history-list">
              {searchHistory.map((item, index) => (
                <li key={index}>
                  <button className="history-item" onClick={() => handleHistoryClick(item)} title={item}>
                    <span className="history-icon">🕐</span>
                    <span className="history-text">{item}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="sidebar-footer">
          <button className="sidebar-logout-btn" onClick={() => { navigate('/login'); closeSidebar(); }}>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Navbar;