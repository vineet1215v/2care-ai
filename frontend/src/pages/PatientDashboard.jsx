/**
 * Patient Dashboard — Personal Health Wallet Experience
 * Clean mobile-dashboard reference structure with live reports, vitals, and Digital Health Card.
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { reportService } from '../services/reportService';
import { vitalService } from '../services/vitalService';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HealthChatbot from '../components/HealthChatbot';
import CareTracker from '../components/CareTracker';
import './Dashboard.css';

const patientSlides = [
  {
    eyebrow: 'ALL YOUR RECORDS TOGETHER',
    title: 'Keep your family health history safe & ready',
    accent: 'Upload lab PDFs, X-rays, MRI scans, and prescriptions in seconds.',
    ctaText: 'UPLOAD REPORT',
    ctaTo: '/reports/upload'
  },
  {
    eyebrow: 'TRACK WHAT MATTERS',
    title: 'Spot changes in your vitals over time',
    accent: 'Clear charts for blood sugar, blood pressure, heart rate, and more.',
    ctaText: 'VIEW VITALS',
    ctaTo: '/vitals'
  },
  {
    eyebrow: 'SIMPLE & PRIVATE SHARING',
    title: 'Share any report safely with your doctor',
    accent: 'Give view-only access to one file at a time, with optional expiry dates.',
    ctaText: 'MY REPORTS',
    ctaTo: '/reports'
  }
];

const PatientDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalReports: 0,
    latestUpload: null,
    totalVitals: 0
  });
  const [recentReports, setRecentReports] = useState([]);
  const [vitalTypes, setVitalTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeModal, setActiveModal] = useState(null); // 'details' | 'card' | null

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % patientSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [reportsData, vitalsData] = await Promise.all([
        reportService.getReports({ limit: 5 }),
        vitalService.getVitalTypes()
      ]);

      setRecentReports(reportsData.reports || []);
      setVitalTypes(vitalsData.vital_types || []);

      setStats({
        totalReports: reportsData.pagination?.total || 0,
        latestUpload: reportsData.reports?.[0]?.uploaded_at || null,
        totalVitals: vitalsData.vital_types?.length || 0
      });
    } catch (error) {
      console.error('Error fetching patient dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No uploads yet';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const memberName = user?.full_name || 'Member';
  const healthId = user?.id ? `PT-${String(user.id).padStart(5, '0')}` : 'PT-00001';
  const currentSlide = patientSlides[slideIdx];

  if (loading) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <div className="page-container">
            <div className="loading">Loading your health wallet...</div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="app-shell has-mobile-bar">
      <Navbar overlay />

      <main className="app-main">
        {/* Compact Blue Top Backdrop */}
        <section className="dash-top-bg">
          <div className="dash-top-inner">
            <div>
              <div className="dash-top-title">My Health Dashboard</div>
              <div className="dash-top-sub">Your personal reports, vitals &amp; doctor sharing</div>
            </div>
            <div className="dash-top-actions">
              <button
                type="button"
                className="dash-icon-btn"
                onClick={fetchDashboardData}
                title="Refresh dashboard"
                aria-label="Refresh dashboard"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <polyline points="21 3 21 9 15 9" />
                </svg>
              </button>
              <Link to="/reports" className="dash-icon-btn" title="My Reports" aria-label="My Reports">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </Link>
              <button
                type="button"
                className="dash-icon-btn"
                onClick={() => setActiveModal('details')}
                title="My Details"
                aria-label="My Details"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="10" r="3" />
                  <path d="M7 18c1.3-2 3-3 5-3s3.7 1 5 3" />
                </svg>
              </button>
            </div>
          </div>
        </section>

        <div className="dash-container">
          {/* 1. Greeting & 5 Circular Quick-Action Icons */}
          <div className="dash-card dash-greeting-card">
            <div className="dash-greet-header">
              <div>
                <div className="dash-hi-line">
                  Hi, <span>{memberName}</span>
                </div>
                <div className="dash-member-sub">
                  Health ID: <strong>{healthId}</strong> • Latest upload: {formatDate(stats.latestUpload)}
                </div>
              </div>
              <Link to="/reports" className="dash-view-all-btn">
                View All Reports
              </Link>
            </div>

            <div className="dash-divider" />

            <div className="dash-circle-grid">
              <button
                type="button"
                className="dash-circle-item"
                onClick={() => setActiveModal('details')}
              >
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="9" y1="13" x2="15" y2="13" />
                    <line x1="9" y1="17" x2="13" y2="17" />
                  </svg>
                </span>
                <span className="dash-circle-label">My Details</span>
              </button>

              <button
                type="button"
                className="dash-circle-item"
                onClick={() => setActiveModal('card')}
              >
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
                    <path d="M12 9v5M9.5 11.5h5" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="dash-circle-label">Health Card</span>
              </button>

              <Link to="/vitals" className="dash-circle-item">
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <polyline points="7 13 10 10 13 14 17 9" />
                  </svg>
                </span>
                <span className="dash-circle-label">Vitals</span>
              </Link>

              <Link to="/reports" className="dash-circle-item">
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="9 14 11 16 15 12" />
                  </svg>
                </span>
                <span className="dash-circle-label">My Documents</span>
              </Link>

              <Link to="/reports/upload" className="dash-circle-item">
                <span className="dash-circle-icon is-highlight">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </span>
                <span className="dash-circle-label">Upload Report</span>
              </Link>
            </div>
          </div>

          {/* 2. Rotating Highlight Banner */}
          <div className="dash-banner">
            <div className="dash-banner-visual" aria-hidden="true">
              <div className="banner-shield-wrap">
                <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
                  <circle cx="32" cy="32" r="30" fill="rgba(255,255,255,0.12)" />
                  <path d="M32 12L48 19V32C48 42.2 40.8 49.6 32 52.8C23.2 49.6 16 42.2 16 32V19L32 12Z" fill="#ffffff" />
                  <path d="M24 32.5L29.5 38L41 26.5" stroke="#1268b1" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>

            <div className="dash-banner-copy">
              <span className="dash-banner-eyebrow">{currentSlide.eyebrow}</span>
              <h2>{currentSlide.title}</h2>
              <p>{currentSlide.accent}</p>
              <Link to={currentSlide.ctaTo} className="btn btn-primary btn-small">
                {currentSlide.ctaText}
              </Link>
            </div>

            <div className="dash-banner-dots">
              {patientSlides.map((s, i) => (
                <button
                  key={s.eyebrow}
                  type="button"
                  className={i === slideIdx ? 'active' : ''}
                  onClick={() => setSlideIdx(i)}
                  aria-label={`Show slide ${i + 1}`}
                />
              ))}
            </div>
          </div>

          {/* 3. Smart Summary Cards Row */}
          <div className="dash-feature-row">
            <div className="dash-card dash-genie-card">
              <div className="genie-top">
                <div className="genie-brand">
                  <span className="genie-mark">2c</span>
                  <span className="genie-name">Report<strong>Vault</strong></span>
                </div>
                <span className="dash-pill-badge">
                  Active Reports : {stats.totalReports}
                </span>
              </div>
              <p className="genie-links">
                <Link to="/reports/upload">Document Upload</Link>
                <span>|</span>
                <Link to="/reports">Report Search</Link>
                <span>|</span>
                <Link to="/reports">Doctor Sharing</Link>
              </p>
              <div className="genie-foot">
                <span>Latest upload: <strong>{formatDate(stats.latestUpload)}</strong></span>
                <Link to="/reports/upload" className="text-btn-link is-blue">+ Add new report ›</Link>
              </div>
            </div>

            <div className="dash-card dash-genie-card">
              <div className="genie-top">
                <div className="genie-brand">
                  <span className="genie-mark is-green">♥</span>
                  <span className="genie-name">Vitals<strong>Check</strong></span>
                </div>
                <span className="dash-pill-badge is-green">
                  Tracked : {stats.totalVitals}
                </span>
              </div>

              {vitalTypes.length === 0 ? (
                <>
                  <p className="genie-links">
                    Blood Sugar | Blood Pressure | Heart Rate | Cholesterol
                  </p>
                  <div className="genie-foot">
                    <span>No vital readings recorded yet</span>
                    <Link to="/reports/upload" className="text-btn-link is-blue">Record vitals ›</Link>
                  </div>
                </>
              ) : (
                <div className="vital-mini-grid">
                  {vitalTypes.slice(0, 3).map((vt) => (
                    <Link key={vt.vital_type} to="/vitals" className="vital-mini-chip">
                      <span className="vm-name">{vt.vital_type}</span>
                      <strong className="vm-val">
                        {vt.latest_value} <small>{vt.latest_unit}</small>
                      </strong>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Daily Health Check-in & Medicines Schedule */}
          <CareTracker
            defaultIssue={recentReports[0]?.title || ''}
            vitalTypes={vitalTypes}
          />

          {/* 4. Health Checkup & Recent Reports */}
          <div className="dash-card dash-reports-card">
            <div className="dash-section-head">
              <div>
                <h2>Health Checkup &amp; Recent Reports</h2>
                <p>Your latest uploaded and shared medical documents</p>
              </div>
              <Link to="/reports" className="btn btn-secondary btn-small">
                View All Reports
              </Link>
            </div>

            {recentReports.length === 0 ? (
              <div className="empty-state">
                <p>No reports uploaded yet. Upload your first lab report or scan to get started!</p>
                <Link to="/reports/upload" className="btn btn-primary">+ Upload First Report</Link>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Report Title</th>
                      <th>Category</th>
                      <th>Report Date</th>
                      <th>Vitals</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentReports.map((report) => (
                      <tr key={report.id}>
                        <td>
                          <Link to={`/reports/${report.id}`} className="report-link">
                            {report.title}
                          </Link>
                        </td>
                        <td><span className="badge">{report.report_type}</span></td>
                        <td>{formatDate(report.report_date)}</td>
                        <td><span className="vitals-pill">{report.vitals_count || 0} tracked</span></td>
                        <td style={{ textAlign: 'right' }}>
                          <Link to={`/reports/${report.id}`} className="btn btn-secondary btn-small">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 5. Blue Quick-Action Strip */}
          <nav className="dash-bottom-strip" aria-label="Quick actions">
            <Link to="/reports/upload" className="dash-bottom-item">
              <span className="db-icon-dot">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <i className="db-red-dot" />
              </span>
              <span>Upload Report</span>
            </Link>
            <Link to="/reports" className="dash-bottom-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span>My Documents</span>
            </Link>
            <Link to="/vitals" className="dash-bottom-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <span>Vitals Trends</span>
            </Link>
          </nav>
        </div>
      </main>

      {/* My Details Modal */}
      {activeModal === 'details' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>My Account Details</h2>
            <div className="detail-rows">
              <div className="detail-row"><span>Full Name</span><strong>{memberName}</strong></div>
              <div className="detail-row"><span>Email Address</span><strong>{user?.email || '—'}</strong></div>
              <div className="detail-row"><span>Health ID</span><strong>{healthId}</strong></div>
              <div className="detail-row"><span>Saved Reports</span><strong>{stats.totalReports}</strong></div>
              <div className="detail-row"><span>Vitals Tracked</span><strong>{stats.totalVitals}</strong></div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setActiveModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Health Card Modal */}
      {activeModal === 'card' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Digital Health Card</h2>
            <div className="health-id-card">
              <div className="hid-top">
                <span className="hid-brand">2care <span>Health Wallet</span></span>
                <span className="hid-pill">ACTIVE</span>
              </div>
              <div className="hid-name">{memberName}</div>
              <div className="hid-email">{user?.email || ''}</div>
              <div className="hid-bottom">
                <div><small>HEALTH ID</small><strong>{healthId}</strong></div>
                <div><small>REPORTS</small><strong>{stats.totalReports}</strong></div>
                <div><small>VITALS</small><strong>{stats.totalVitals}</strong></div>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print Card</button>
              <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <HealthChatbot role="patient" user={user} onDashboardUpdate={fetchDashboardData} />

      <Footer />
    </div>
  );
};

export default PatientDashboard;
