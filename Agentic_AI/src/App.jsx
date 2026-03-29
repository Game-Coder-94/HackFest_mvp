import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Import Components
import Layout from './components/layout';
import ProtectedRoute from './components/protectedroute';

// Import Pages
import Login from './pages/login';
import Signup from './pages/signup';
import LandingPage from './pages/landingpage';
import QueryPage from './pages/query';

// Import Global CSS
import './index.css';

function App() {
  return (
    <Router>
      {/* The Layout wraps everything to provide the Navbar and Background Glows */}
      <Layout>
        <Routes>
          {/* Public Routes: Accessible to everyone */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* Protected Routes: Only accessible if 'isLoggedIn' is true in localStorage */}
          <Route 
            path="/launchpad" 
            element={
              <ProtectedRoute>
                <LandingPage />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/query" 
            element={
              <ProtectedRoute>
                <QueryPage />
              </ProtectedRoute>
            } 
          />

          {/* Default Route: Redirects any unknown path to Login */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;