/**
 * Doctor Dashboard — Clinical Decision Support & Resource Optimization
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { careService } from '../services/careService';
import { reportService } from '../services/reportService';
import { vitalService } from '../services/vitalService';
import {
  INITIAL_TRIAGE_QUEUE,
  INITIAL_RECOMMENDATIONS,
  SILENT_FAILURE_WATCH,
  fetchTriageQueue,
  fetchRecommendations,
  fetchSilentFailureWatch,
  recordClinicianDecision
} from '../services/clinicalService';
import {
  TrajectoryPanel,
  SeverityQueuePanel,
  RecommendationsPanel,
  HospitalTwinPanel
} from '../components/ClinicalPanels';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HealthChatbot from '../components/HealthChatbot';
import './Dashboard.css';

const bannerSlides = [
  {
    eyebrow: 'TRAJECTORY FORECASTING',
    title: 'Predict evolving diseases before symptoms turn critical',
    accent: 'Model likely conditions and 24-hour risk progression from presenting symptoms.',
    ctaText: 'OPEN FORECAST',
    tab: 'forecast'
  },
  {
    eyebrow: 'SEVERITY PRIORITIZATION',
    title: 'Rank patients by time to irreversible harm',
    accent: 'Dynamic triage queue ensures fastest-deteriorating patients are reviewed first.',
    ctaText: 'VIEW QUEUE',
    tab: 'triage'
  },
  {
    eyebrow: 'HOSPITAL DIGITAL TWIN',
    title: 'Simulate ICU beds, staff load & equipment demand',
    accent: 'Anticipate peak-load shortages early and allocate resources proactively.',
    ctaText: 'RUN SIMULATION',
    tab: 'twin'
  }
];

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalReports: 0,
    latestUpload: null,
    totalVitals: 0
  });
  const [recentReports, setRecentReports] = useState([]);
  const [vitalTypes, setVitalTypes] = useState([]);
  const [patients, setPatients] = useState([]);
  const [patientCheckins, setPatientCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [activeModal, setActiveModal] = useState(null);

  const [triageQueue, setTriageQueue] = useState(INITIAL_TRIAGE_QUEUE);
  const [recommendations, setRecommendations] = useState(INITIAL_RECOMMENDATIONS);
  const [silentWatch, setSilentWatch] = useState(SILENT_FAILURE_WATCH);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % bannerSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [reportsData, vitalsData, patientsData, checkinsData, queueData, recData, watchData] = await Promise.all([
        reportService.getReports({ limit: 10 }),
        vitalService.getVitalTypes(),
        authService.getPatients(),
        careService.getCheckins('all'),
        fetchTriageQueue(),
        fetchRecommendations(),
        fetchSilentFailureWatch()
      ]);

      setRecentReports(reportsData.reports || []);
      setVitalTypes(vitalsData.vital_types || []);
      setPatients(patientsData.patients || []);
      setPatientCheckins(checkinsData.checkins || []);
      setTriageQueue(queueData);
      setRecommendations(recData);
      setSilentWatch(watchData);

      setStats({
        totalReports: reportsData.pagination?.total || 0,
        latestUpload: reportsData.reports?.[0]?.uploaded_at || null,
        totalVitals: vitalsData.vital_types?.length || 0
      });
    } catch (error) {
      console.error('Error fetching doctor dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleQueueDecision = (id, status) => {
    const target = triageQueue.find((item) => item.id === id);
    setTriageQueue((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    recordClinicianDecision({
      itemId: id,
      itemType: 'triage',
      decision: status,
      patient: target?.patient
    });
  };

  const handleRecDecision = (id, decision) => {
    const target = recommendations.find((item) => item.id === id);
    setRecommendations((prev) => prev.map((item) => (item.id === id ? { ...item, decision } : item)));
    recordClinicianDecision({
      itemId: id,
      itemType: 'recommendation',
      decision,
      patient: target?.patient
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No uploads yet';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const rawName = (user?.full_name || 'Clinician').trim();
  const displayName = /^dr\.?\s/i.test(rawName) ? rawName : `Dr. ${rawName}`;
  const clinicianId = user?.id ? `DR-${String(user.id).padStart(5, '0')}` : 'DR-00001';
  const pendingAlerts = triageQueue.filter((item) => item.status === 'Pending Review').length;
  const watchCount = silentWatch.filter((item) => item.state !== 'Stable').length;
  const currentSlide = bannerSlides[slideIdx];

  const openModuleTab = (tab) => {
    setActiveTab(tab);
    const el = document.getElementById('pg-workspace');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <div className="page-container">
            <div className="loading">Loading clinical dashboard...</div>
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
              <div className="dash-top-title">Clinical Dashboard</div>
              <div className="dash-top-sub">Decision Support &amp; Hospital Resource Optimization</div>
            </div>
            <div className="dash-top-actions">
              <button
                type="button"
                className="dash-icon-btn"
                onClick={fetchDashboardData}
                title="Refresh data"
                aria-label="Refresh data"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <polyline points="21 3 21 9 15 9" />
                </svg>
              </button>
              <button
                type="button"
                className="dash-icon-btn"
                onClick={() => openModuleTab('triage')}
                title="Priority alerts"
                aria-label="Priority alerts"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </button>
              <button
                type="button"
                className="dash-icon-btn"
                onClick={() => setActiveModal('details')}
                title="Account details"
                aria-label="Account details"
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
          {/* 1. Greeting & 5 Circular Clinical Module Icons */}
          <div className="dash-card dash-greeting-card">
            <div className="dash-greet-header">
              <div>
                <div className="dash-hi-line">
                  Welcome, <span>{displayName}</span>
                </div>
                <div className="dash-member-sub">
                  Clinician ID: <strong>{clinicianId}</strong> • Registered Patients: <strong>{patients.length}</strong> • Pending Reviews: <strong>{pendingAlerts}</strong> • Total Records: <strong>{stats.totalReports}</strong>
                </div>
              </div>
              <button
                type="button"
                className="dash-view-all-btn"
                onClick={() => setActiveModal('card')}
              >
                View Clinician ID Card
              </button>
            </div>

            <div className="dash-divider" />

            <div className="dash-circle-grid">
              <button
                type="button"
                className={`dash-circle-item ${activeTab === 'forecast' ? 'is-active' : ''}`}
                onClick={() => openModuleTab('forecast')}
              >
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                </span>
                <span className="dash-circle-label">Disease Forecast</span>
              </button>

              <button
                type="button"
                className={`dash-circle-item ${activeTab === 'triage' ? 'is-active' : ''}`}
                onClick={() => openModuleTab('triage')}
              >
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                </span>
                <span className="dash-circle-label">Triage Queue</span>
              </button>

              <button
                type="button"
                className={`dash-circle-item ${activeTab === 'care' ? 'is-active' : ''}`}
                onClick={() => openModuleTab('care')}
              >
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </span>
                <span className="dash-circle-label">Care Windows</span>
              </button>

              <Link to="/reports" className="dash-circle-item">
                <span className="dash-circle-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="9 14 11 16 15 12" />
                  </svg>
                </span>
                <span className="dash-circle-label">Patient Records</span>
              </Link>

              <button
                type="button"
                className={`dash-circle-item ${activeTab === 'twin' ? 'is-active' : ''}`}
                onClick={() => openModuleTab('twin')}
              >
                <span className="dash-circle-icon is-highlight">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <path d="M12 8v8M8 12h8" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="dash-circle-label">Hospital Twin</span>
              </button>
            </div>
          </div>

          {/* 2. Rotating Clinical Highlight Banner */}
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
              <button
                type="button"
                className="btn btn-primary btn-small"
                onClick={() => openModuleTab(currentSlide.tab)}
              >
                {currentSlide.ctaText}
              </button>
            </div>

            <div className="dash-banner-dots">
              {bannerSlides.map((s, i) => (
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
                  <span className="genie-mark">PG</span>
                  <span className="genie-name">Triage<strong>Assist</strong></span>
                </div>
                <span className="dash-pill-badge">
                  Pending Alerts : {pendingAlerts}
                </span>
              </div>
              <p className="genie-links">
                <button type="button" className="text-btn-link" onClick={() => openModuleTab('forecast')}>
                  Trajectory Forecast
                </button>
                <span>|</span>
                <button type="button" className="text-btn-link" onClick={() => openModuleTab('triage')}>
                  Severity Ranking
                </button>
                <span>|</span>
                <button type="button" className="text-btn-link" onClick={() => openModuleTab('care')}>
                  Care Windows
                </button>
              </p>
              <div className="genie-foot">
                <span>Top alert: <strong>{triageQueue[0]?.patient}</strong> ({triageQueue[0]?.timeWindow})</span>
                <button type="button" className="text-btn-link is-blue" onClick={() => openModuleTab('triage')}>
                  Review queue ›
                </button>
              </div>
            </div>

            <div className="dash-card dash-genie-card">
              <div className="genie-top">
                <div className="genie-brand">
                  <span className="genie-mark is-green">♥</span>
                  <span className="genie-name">SilentFailure<strong>Watch</strong></span>
                </div>
                <span className="dash-pill-badge is-green">
                  Watch Items : {watchCount}
                </span>
              </div>

              <div className="vital-mini-grid">
                {silentWatch.slice(0, 3).map((item) => (
                  <div key={item.id} className="vital-mini-chip">
                    <span className="vm-name">{item.patient.split(' (')[0]}</span>
                    <strong className={`vm-val sf-${item.state.toLowerCase()}`}>
                      {item.state}
                    </strong>
                    <small className="vm-sub">{item.actual}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Interactive Clinical Workspace Tabs */}
          <div id="pg-workspace" className="pg-tabs-bar">
            <button type="button" className={`pg-tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
              Overview &amp; Reports
            </button>
            <button type="button" className={`pg-tab-btn ${activeTab === 'forecast' ? 'active' : ''}`} onClick={() => setActiveTab('forecast')}>
              Disease Forecast
            </button>
            <button type="button" className={`pg-tab-btn ${activeTab === 'triage' ? 'active' : ''}`} onClick={() => setActiveTab('triage')}>
              Severity Queue ({pendingAlerts})
            </button>
            <button type="button" className={`pg-tab-btn ${activeTab === 'care' ? 'active' : ''}`} onClick={() => setActiveTab('care')}>
              Care Windows
            </button>
            <button type="button" className={`pg-tab-btn ${activeTab === 'twin' ? 'active' : ''}`} onClick={() => setActiveTab('twin')}>
              Hospital Twin
            </button>
          </div>

          {activeTab === 'forecast' && <TrajectoryPanel />}
          {activeTab === 'triage' && (
            <SeverityQueuePanel queue={triageQueue} onUpdateStatus={handleQueueDecision} />
          )}
          {activeTab === 'care' && (
            <RecommendationsPanel recommendations={recommendations} onDecision={handleRecDecision} />
          )}
          {activeTab === 'twin' && <HospitalTwinPanel />}

          {activeTab === 'overview' && (
            <>
              <div className="dash-card">
                <div className="dash-section-head">
                  <div>
                    <h2>Clinical &amp; Hospital Intelligence</h2>
                    <p>Decision support modules — final approval always remains with the clinician</p>
                  </div>
                  <span className="pg-note-pill">Sample clinical cases</span>
                </div>

                <div className="pg-overview-grid">
                  <button type="button" className="pg-ov-card" onClick={() => setActiveTab('forecast')}>
                    <strong>Trajectory Forecast</strong>
                    <span>Model evolving symptoms over 24 hours</span>
                  </button>
                  <button type="button" className="pg-ov-card" onClick={() => setActiveTab('triage')}>
                    <strong>Severity Ranking</strong>
                    <span>{pendingAlerts} cases awaiting review</span>
                  </button>
                  <button type="button" className="pg-ov-card" onClick={() => setActiveTab('care')}>
                    <strong>Decision Windows</strong>
                    <span>Safety-checked next-step actions</span>
                  </button>
                  <button type="button" className="pg-ov-card" onClick={() => setActiveTab('twin')}>
                    <strong>Resource Simulation</strong>
                    <span>Forecast ICU beds &amp; staff load</span>
                  </button>
                </div>
              </div>

              {/* Daily Patient Progress Check-ins */}
              {patientCheckins.length > 0 && (
                <div className="dash-card dash-reports-card">
                  <div className="dash-section-head">
                    <div>
                      <h2>Daily Patient Check-ins</h2>
                      <p>Self-reported daily progress submitted by patients</p>
                    </div>
                  </div>
                  <div className="table-wrap">
                    <table className="reports-table">
                      <thead>
                        <tr>
                          <th>Patient</th>
                          <th>Health Issue</th>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {patientCheckins.slice(0, 8).map((c) => (
                          <tr key={c.id}>
                            <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.patient_name}</td>
                            <td>{c.issue_name}</td>
                            <td>{c.checkin_date}</td>
                            <td>
                              <span className={`sev-pill ${c.status === 'Worse' ? 'sev-critical' : c.status === 'Same' ? 'sev-high' : 'sev-low'}`}>
                                {c.status}
                              </span>
                            </td>
                            <td>{c.note || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Registered Patients Roster */}
              <div className="dash-card dash-reports-card">
                <div className="dash-section-head">
                  <div>
                    <h2>Registered Patients ({patients.length})</h2>
                    <p>All patient accounts and their health wallet activity</p>
                  </div>
                </div>

                {patients.length === 0 ? (
                  <div className="empty-state">
                    <p>No patient accounts registered yet.</p>
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="reports-table">
                      <thead>
                        <tr>
                          <th>Patient ID</th>
                          <th>Full Name</th>
                          <th>Email</th>
                          <th>Reports</th>
                          <th>Vitals</th>
                          <th>Latest Upload</th>
                        </tr>
                      </thead>
                      <tbody>
                        {patients.map((pt) => (
                          <tr key={pt.id}>
                            <td><strong>PT-{String(pt.id).padStart(5, '0')}</strong></td>
                            <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{pt.full_name}</td>
                            <td>{pt.email}</td>
                            <td><span className="badge">{pt.reports_count || 0} reports</span></td>
                            <td><span className="vitals-pill">{pt.vitals_count || 0} readings</span></td>
                            <td>{formatDate(pt.latest_upload)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="dash-card dash-reports-card">
                <div className="dash-section-head">
                  <div>
                    <h2>All Patient EHR &amp; Medical Reports</h2>
                    <p>
                      {stats.totalReports} total patient reports • {stats.totalVitals} vital types • Latest: {formatDate(stats.latestUpload)}
                    </p>
                  </div>
                  <Link to="/reports" className="btn btn-secondary btn-small">
                    View All Reports
                  </Link>
                </div>

                {recentReports.length === 0 ? (
                  <div className="empty-state">
                    <p>No patient reports have been uploaded yet.</p>
                    <Link to="/reports/upload" className="btn btn-primary">+ Upload Report</Link>
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="reports-table">
                      <thead>
                        <tr>
                          <th>Patient</th>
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
                            <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                              {report.patient_name || 'Patient'}
                            </td>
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

                {vitalTypes.length > 0 && (
                  <div className="vital-strip-inline">
                    {vitalTypes.slice(0, 4).map((vt) => (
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
            </>
          )}

          {/* 5. Blue Quick-Action Strip */}
          <nav className="dash-bottom-strip" aria-label="Quick clinical actions">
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
              <span>Patient Records</span>
            </Link>
            <button
              type="button"
              className="dash-bottom-item"
              onClick={() => openModuleTab('twin')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M12 8v8M8 12h8" strokeLinecap="round" />
              </svg>
              <span>Hospital Twin</span>
            </button>
          </nav>

          <p className="pg-disclaimer">
            Assisted decision support only — all insights are explainable, and final clinical decisions remain under qualified doctor control.
          </p>
        </div>
      </main>

      {/* Account Details Modal */}
      {activeModal === 'details' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Clinician Details</h2>
            <div className="detail-rows">
              <div className="detail-row"><span>Name</span><strong>{displayName}</strong></div>
              <div className="detail-row"><span>Email Address</span><strong>{user?.email || '—'}</strong></div>
              <div className="detail-row"><span>Clinician ID</span><strong>{clinicianId}</strong></div>
              <div className="detail-row"><span>Pending Alerts</span><strong>{pendingAlerts}</strong></div>
              <div className="detail-row"><span>Shared Reports</span><strong>{stats.totalReports}</strong></div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setActiveModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Clinician ID Card Modal */}
      {activeModal === 'card' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Clinician ID Card</h2>
            <div className="health-id-card">
              <div className="hid-top">
                <span className="hid-brand">2care <span>Clinical</span></span>
                <span className="hid-pill">VERIFIED</span>
              </div>
              <div className="hid-name">{displayName}</div>
              <div className="hid-email">{user?.email || ''}</div>
              <div className="hid-bottom">
                <div><small>CLINICIAN ID</small><strong>{clinicianId}</strong></div>
                <div><small>ALERTS</small><strong>{pendingAlerts}</strong></div>
                <div><small>RECORDS</small><strong>{stats.totalReports}</strong></div>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print Card</button>
              <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <HealthChatbot role="doctor" user={user} onDashboardUpdate={fetchDashboardData} />

      <Footer />
    </div>
  );
};

export default DoctorDashboard;
