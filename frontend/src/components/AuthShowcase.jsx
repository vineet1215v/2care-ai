/**
 * Clean, Uncluttered Care-themed Auth Layout for Login & Register
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import '../pages/Auth.css';

const features = [
  {
    title: 'Blood Tests & Labs',
    desc: 'Store CBC, lipid panels, and lab PDFs in one timeline.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    )
  },
  {
    title: 'Scans & Prescriptions',
    desc: 'Preview X-rays, MRIs, and doctor notes anytime.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    )
  },
  {
    title: 'Vitals Trends',
    desc: 'Track blood sugar, BP, and heart rate with clean charts.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    )
  },
  {
    title: 'Secure Sharing',
    desc: 'Share read-only report links with expiry control.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    )
  }
];

const AuthShowcase = ({ children }) => {
  const location = useLocation();
  const isRegister = location.pathname === '/register';

  return (
    <div className="app-shell">
      <Navbar overlay />

      <main className="app-main">
        {/* Clean Split Blue Hero */}
        <section className="clean-hero">
          <div className="clean-hero-inner">
            <div className="clean-hero-copy">
              <h1>
                Your family health records, <span className="marker-highlight-dark">all in one place</span>
              </h1>
              <p>
                Upload medical reports, track vitals over time, and share documents safely with doctors.
              </p>

              <ul className="clean-checklist">
                <li>
                  <span className="clean-check">✓</span>
                  PDF, JPG &amp; PNG reports up to 10MB
                </li>
                <li>
                  <span className="clean-check">✓</span>
                  Automatic vitals charts &amp; summaries
                </li>
                <li>
                  <span className="clean-check">✓</span>
                  Private, secure access &amp; read-only sharing
                </li>
              </ul>
            </div>

            {/* Clean White Auth Card */}
            <div className="clean-auth-card">
              <div className="clean-auth-tabs">
                <Link to="/login" className={`clean-tab ${!isRegister ? 'active' : ''}`}>
                  Login
                </Link>
                <Link to="/register" className={`clean-tab ${isRegister ? 'active' : ''}`}>
                  Register
                </Link>
              </div>
              {children}
            </div>
          </div>
        </section>

        {/* Simple 4-Card Features Band */}
        <section className="clean-band-gray" id="features">
          <div className="clean-container">
            <div className="clean-section-head">
              <h2>Everything you need for your health wallet</h2>
              <p>Simple, private, and organized for everyday doctor visits.</p>
            </div>

            <div className="clean-features-grid">
              {features.map((item) => (
                <div key={item.title} className="clean-feature-card">
                  <span className="clean-feature-icon">{item.icon}</span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Simple 3-Step Band */}
        <section className="clean-band-white" id="how-it-works">
          <div className="clean-container">
            <div className="clean-steps-row">
              <div className="clean-step">
                <span className="step-num">1</span>
                <div>
                  <h3>Create your account</h3>
                  <p>Sign up free in under a minute.</p>
                </div>
              </div>
              <div className="clean-step">
                <span className="step-num">2</span>
                <div>
                  <h3>Upload reports &amp; vitals</h3>
                  <p>Add lab PDFs, scans, and health readings.</p>
                </div>
              </div>
              <div className="clean-step">
                <span className="step-num">3</span>
                <div>
                  <h3>Track &amp; share securely</h3>
                  <p>View trends or share read-only with your doctor.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default AuthShowcase;
