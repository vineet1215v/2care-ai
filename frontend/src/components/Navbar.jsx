/**
 * Clean Care-themed Sticky Navigation Bar
 * Logged out: Login + Register buttons (no Support button, no noisy utility strip)
 * Logged in: Dashboard, My Reports, Upload, Vitals + Logout & + Upload
 */

import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = ({ overlay = false }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isLightMode = overlay && !scrolled && !menuOpen;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      className={`hm-header ${overlay ? 'is-overlay' : 'is-solid'} ${scrolled ? 'is-scrolled' : ''} ${menuOpen ? 'menu-open' : ''}`}
    >
      <div className="hm-header-inner">
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          className={`brand-mark ${isLightMode ? 'brand-light' : ''}`}
        >
          <span className="brand-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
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
        </Link>

        <button
          type="button"
          className="mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {menuOpen ? (
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            )}
          </svg>
        </button>

        <div className={`hm-header-collapse ${menuOpen ? 'open' : ''}`}>
          {isAuthenticated ? (
            <>
              <nav className="hm-header-nav">
                <NavLink to="/dashboard" className="hm-nav-link" onClick={() => setMenuOpen(false)}>
                  Dashboard
                </NavLink>
                <NavLink to="/reports" end className="hm-nav-link" onClick={() => setMenuOpen(false)}>
                  My Reports
                </NavLink>
                <NavLink to="/reports/upload" className="hm-nav-link" onClick={() => setMenuOpen(false)}>
                  Upload
                </NavLink>
                <NavLink to="/vitals" className="hm-nav-link" onClick={() => setMenuOpen(false)}>
                  Vitals
                </NavLink>
              </nav>

              <div className="hm-header-cta">
                <span className="hm-user-greeting" title={user?.email || ''}>
                  Hi, {user?.full_name?.split(' ')[0] || 'Member'}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`btn btn-small ${isLightMode ? 'btn-outline-light' : 'btn-secondary'}`}
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <nav className="hm-header-nav">
                <a href="/#features" className="hm-nav-link" onClick={() => setMenuOpen(false)}>
                  Features
                </a>
                <a href="/#how-it-works" className="hm-nav-link" onClick={() => setMenuOpen(false)}>
                  How It Works
                </a>
                <a href="/#faq" className="hm-nav-link" onClick={() => setMenuOpen(false)}>
                  FAQs
                </a>
              </nav>

              <div className="hm-header-cta">
                <Link
                  to="/login"
                  className={`btn btn-small ${isLightMode ? 'btn-outline-light' : 'btn-secondary'}`}
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary btn-small"
                  onClick={() => setMenuOpen(false)}
                >
                  Register
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
