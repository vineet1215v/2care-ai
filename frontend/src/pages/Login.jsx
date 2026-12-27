/**
 * Standalone Login Page
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="app-main auth-standalone-bg">
        <div className="clean-auth-card auth-standalone-card">
          <div className="clean-auth-tabs">
            <Link to="/login" className="clean-tab active">Login</Link>
            <Link to="/register" className="clean-tab">Register</Link>
          </div>

          <h1 className="clean-auth-title">Welcome back</h1>
          <p className="clean-auth-subtitle">Sign in to access your reports and vitals.</p>

          <form onSubmit={handleSubmit} className="clean-auth-form">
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
                placeholder="Enter your password"
                required
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button type="submit" className="btn btn-primary btn-lg clean-submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="clean-auth-switch">
            New to 2Care? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Login;
