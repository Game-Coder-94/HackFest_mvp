import React from 'react';
import Navbar from './navbar';
import './layout.css';
import './navbar.css';


const Layout = ({ children }) => {
  return (
    <div className="app-container">
      {/* Background Decorative Elements */}
      <div className="glow-circle blue-glow"></div>
      <div className="glow-circle purple-glow"></div>

      {/* Persistent Navbar */}
      <Navbar />

      {/* Page Content */}
      <main className="content-area">
        {children}
      </main>
    </div>
  );
};

export default Layout;