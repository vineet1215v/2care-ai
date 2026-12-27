/**
 * Clean Minimal White Footer (matches Care theme without clutter)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="chil-footer">
      <div className="chil-footer-inner">
        <div className="brand-mark">
          <span className="brand-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 21s-7-4.35-9.2-8.4C1.2 9.5 3.1 6 6.6 6c2 0 3.4 1.1 4.4 2.4h2C14 7.1 15.4 6 17.4 6c3.5 0 5.4 3.5 3.8 6.6C19 16.65 12 21 12 21z"
                fill="#1268b1"
              />
              <path d="M12 10v5M9.5 12.5h5" stroke="#fcde00" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="brand-wordmark">
            <span className="brand-name">2care</span>
            <span className="brand-tagline">Health Wallet</span>
          </span>
        </div>

        <nav className="chil-footer-links">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/reports">Reports</Link>
          <Link to="/reports/upload">Upload</Link>
          <Link to="/vitals">Vitals</Link>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </nav>

        <p className="footer-copy">© {new Date().getFullYear()} 2Care Health Wallet</p>
      </div>
    </footer>
  );
};

export default Footer;
