import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './Signup.css';

const Signup = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.password) {
      setErrorMsg("Please fill in all fields.");
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const response = await fetch('http://localhost:8000/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.fullName,
          email: formData.email,
          password: formData.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('registeredUser', JSON.stringify({
          fullName: formData.fullName,
          email: formData.email
        }));
        navigate('/login');
      } else {
        setErrorMsg(data.detail || "Account creation failed. Please try a different email.");
      }
    } catch (err) {
      setErrorMsg("Network error! Make sure the backend terminal is running.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">A</div>
          <h1>Create Account</h1>
          <p>Join the next generation of AI learning</p>
        </div>

        {errorMsg && <div className="auth-error-msg" style={{ color: '#ef4444', textAlign: 'center', marginBottom: '16px', background: '#fef2f2', padding: '10px', borderRadius: '8px', fontSize: '0.9rem', border: '1px solid #fee2e2' }}>{errorMsg}</div>}

        <form onSubmit={handleSignup} className="auth-form">
          <div className="input-group">
            <label>Full Name</label>
            <input 
              name="fullName"
              type="text" 
              placeholder="Himanshu Kedar" 
              onChange={handleChange}
              required 
            />
          </div>

          <div className="input-group">
            <label>Email Address</label>
            <input 
              name="email"
              type="email" 
              placeholder="name@college.edu" 
              onChange={handleChange}
              required 
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input 
              name="password"
              type="password" 
              placeholder="••••••••" 
              onChange={handleChange}
              required 
            />
          </div>

          <button type="submit" className="signup-submit-btn" disabled={isLoading}>
            {isLoading ? "Creating Account..." : "Create Agent Account"}
          </button>
        </form>

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Login here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Signup;