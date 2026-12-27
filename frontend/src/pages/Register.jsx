/**
 * Register Page
 * Step 1: Choose between Patient and Doctor (two clickable card divs).
 * Step 2: Show the clean registration form for the selected role.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './Auth.css';

const Register = () => {
  const [selectedRole, setSelectedRole] = useState(null); // 'patient' | 'doctor' | null
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (fullName.length < 2) {
      setError('Full name must be at least 2 characters');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      await register(email, password, fullName, selectedRole);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="app-main auth-standalone-bg">
        {!selectedRole ? (
          <div className="role-picker-wrap">
            <div className="role-picker-head">
              <h1>How will you use 2Care?</h1>
              <p>Choose your account type to continue to registration.</p>
            </div>

            <div className="role-picker-grid">
              <div
                className="role-card"
                role="button"
                tabIndex={0}
                onClick={() => { setSelectedRole('patient'); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedRole('patient'); }}
              >
                <span className="role-card-icon">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <h2>Patient</h2>
                <p>Store your personal medical reports, track vitals over time, and share records safely.</p>
                <span className="role-card-cta">Continue as Patient ›</span>
              </div>

              <div
                className="role-card"
                role="button"
                tabIndex={0}
                onClick={() => { setSelectedRole('doctor'); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedRole('doctor'); }}
              >
                <span className="role-card-icon is-doctor">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
                    <path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4" />
                    <circle cx="20" cy="10" r="2" />
                  </svg>
                </span>
                <h2>Doctor</h2>
                <p>Review patient records, run trajectory forecasts, prioritize triage, and plan resources.</p>
                <span className="role-card-cta">Continue as Doctor ›</span>
              </div>
            </div>

            <p className="clean-auth-switch" style={{ marginTop: '24px' }}>
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </div>
        ) : (
          <div className="clean-auth-card auth-standalone-card">
            <div className="clean-auth-tabs">
              <Link to="/login" className="clean-tab">Login</Link>
              <Link to="/register" className="clean-tab active">Register</Link>
            </div>

            <button
              type="button"
              className="role-back-btn"
              onClick={() => { setSelectedRole(null); setError(''); }}
            >
              ← Change role ({selectedRole === 'doctor' ? 'Doctor' : 'Patient'})
            </button>

            <h1 className="clean-auth-title">
              Create {selectedRole === 'doctor' ? 'Doctor' : 'Patient'} Account
            </h1>
            <p className="clean-auth-subtitle">
              {selectedRole === 'doctor'
                ? 'Set up your clinical dashboard in seconds.'
                : 'Start your free health wallet in seconds.'}
            </p>

            <form onSubmit={handleSubmit} className="clean-auth-form">
              <div className="form-group">
                <label htmlFor="fullName">Full name</label>
                <input
                  type="text"
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={selectedRole === 'doctor' ? 'Dr. Your Name' : 'Enter your full name'}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email address</label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                />
              </div>

              {error && <div className="error-message">{error}</div>}

              <button type="submit" className="btn btn-primary btn-lg clean-submit" disabled={loading}>
                {loading ? 'Creating account...' : 'Register'}
              </button>
            </form>

            <p className="clean-auth-switch">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Register;
