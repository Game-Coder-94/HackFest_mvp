import React from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="landing-container">
      <div className="hero-section">
        <h1 className="hero-title">
          What do you like to <span className="highlight">learn</span> today?
        </h1>
        
        <p className="hero-subtitle">
          Experience the power of Agentic AI. Enter a topic, and our autonomous 
          agents will research, synthesize, and generate a comprehensive report 
          tailored just for you.
        </p>

        <div className="action-area">
          <button 
            className="launch-button" 
            onClick={() => navigate('/query')}
          >
            Start My Research
            <span className="button-icon">→</span>
          </button>
        </div>
      </div>

      {/* Decorative AI visual element */}
      <div className="brain-glow"></div>
    </div>
  );
};

export default LandingPage;
