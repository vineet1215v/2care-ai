/**
 * Public Home Page — Clean, Production-Ready Care-themed Landing Experience
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './Auth.css';
import './Home.css';

const features = [
  {
    title: 'Blood Tests & Labs',
    desc: 'Store CBC, lipid panels, sugar tests, and lab PDFs in one tidy timeline.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    )
  },
  {
    title: 'Scans & Prescriptions',
    desc: 'Keep X-rays, MRI scans, and doctor prescriptions easy to find anytime.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    )
  },
  {
    title: 'Vitals Trends',
    desc: 'Follow blood sugar, blood pressure, and heart rate with clear visual charts.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    )
  },
  {
    title: 'Doctor Sharing',
    desc: 'Share specific reports with view-only access and optional expiry dates.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    )
  }
];

const trustPillars = [
  {
    title: 'Private by Default',
    desc: 'Every report you upload stays strictly inside your personal account unless you choose to share it.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    )
  },
  {
    title: 'Full Sharing Control',
    desc: 'Share a single report with your doctor or a family member, set an expiry date, and remove access anytime.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
      </svg>
    )
  },
  {
    title: 'Ready for Every Visit',
    desc: 'Find old blood tests, check vital highs and lows, and open prescriptions right from your phone or laptop.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 15" />
      </svg>
    )
  }
];

const faqs = [
  {
    q: 'What types of medical reports can I save?',
    a: 'You can upload PDF documents and clear JPG or PNG photos of lab reports, X-rays, MRI scans, and prescriptions (up to 10 MB per file).'
  },
  {
    q: 'Who can see my uploaded health documents?',
    a: 'Only you can view your reports. If you choose to share a report with a doctor or family member, they receive view-only access to that specific file.'
  },
  {
    q: 'Can I track health readings like blood sugar and blood pressure?',
    a: 'Yes. Add your readings while uploading a report and 2Care automatically builds easy-to-read charts with your lowest, highest, and average values.'
  },
  {
    q: 'Can I stop sharing a report later?',
    a: 'Absolutely. You can set an expiry date when sharing or remove access in one click from the report page.'
  }
];

const Home = () => {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="app-shell">
      <Navbar overlay />

      <main className="app-main">
        {/* Hero Section with Compact Smartphone Mockup */}
        <section className="home-hero">
          <div className="home-hero-inner">
            <div className="home-hero-copy">
              <h1>
                Your family health records, <span className="hero-yellow-text">all in one place</span>
              </h1>
              <p>
                Store lab reports, prescriptions, and scans safely, track vitals over time, and share documents with doctors in seconds.
              </p>

              <ul className="home-checklist">
                <li>
                  <span className="home-check">✓</span>
                  Upload PDF, JPG &amp; PNG reports up to 10 MB
                </li>
                <li>
                  <span className="home-check">✓</span>
                  Clear vitals charts for sugar, BP &amp; heart rate
                </li>
                <li>
                  <span className="home-check">✓</span>
                  Private vault with view-only doctor sharing
                </li>
              </ul>

              <div className="home-hero-ctas">
                <Link to="/register" className="btn btn-primary btn-lg">
                  Get Started Free
                </Link>
                <Link to="/login" className="btn btn-outline-light btn-lg">
                  Login
                </Link>
              </div>
            </div>

            {/* Slimmer Smartphone Dashboard Preview Mockup */}
            <div className="phone-stage" aria-label="2Care Health Wallet mobile dashboard preview">
              <div className="phone-frame">
                <div className="phone-screen">
                  <div className="phone-status">
                    <span>9:41</span>
                    <span className="phone-island" />
                    <span className="phone-signals">
                      <span className="sig-bars">
                        <i /><i /><i /><i />
                      </span>
                      <span className="sig-bat" />
                    </span>
                  </div>

                  <div className="phone-appbar">
                    <div className="phone-appbar-left">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
                      </svg>
                      <span>Dashboard</span>
                    </div>
                    <div className="phone-appbar-icons">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      </svg>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="9" />
                        <circle cx="12" cy="10" r="3" />
                        <path d="M7 18c1.3-2 3-3 5-3s3.7 1 5 3" />
                      </svg>
                    </div>
                  </div>

                  <div className="phone-top-bg">
                    <div className="phone-card phone-greeting-card">
                      <div className="phone-greet-top">
                        <span className="phone-hi">Hi, <strong>Member</strong></span>
                        <span className="phone-view-link">View Wallet</span>
                      </div>
                      <div className="phone-divider" />
                      <div className="phone-icon-row">
                        <div className="phone-quick-item">
                          <span className="phone-circle-icon">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1268b1" strokeWidth="2">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                            </svg>
                          </span>
                          <span>Details</span>
                        </div>
                        <div className="phone-quick-item">
                          <span className="phone-circle-icon">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1268b1" strokeWidth="2">
                              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
                            </svg>
                          </span>
                          <span>Card</span>
                        </div>
                        <div className="phone-quick-item">
                          <span className="phone-circle-icon">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1268b1" strokeWidth="2">
                              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                            </svg>
                          </span>
                          <span>Vitals</span>
                        </div>
                        <div className="phone-quick-item">
                          <span className="phone-circle-icon">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1268b1" strokeWidth="2">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="9 14 11 16 15 12" />
                            </svg>
                          </span>
                          <span>Docs</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="phone-body">
                    <div className="phone-promo-banner">
                      <div className="promo-illustration" aria-hidden="true">
                        <svg width="42" height="42" viewBox="0 0 64 64" fill="none">
                          <circle cx="32" cy="32" r="28" fill="rgba(255,255,255,0.14)" />
                          <path d="M32 14L46 20V32C46 41 39.8 48.2 32 51C24.2 48.2 18 41 18 32V20L32 14Z" fill="#ffffff" />
                          <path d="M25 32.5L30 37.5L40 27" stroke="#1268b1" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div className="promo-copy">
                        <div className="promo-heading">KEEP YOUR FAMILY SAFE</div>
                        <div className="promo-sub">
                          All reports &amp; vitals in <strong>2care</strong>
                        </div>
                        <Link to="/register" className="promo-cta">
                          START NOW
                        </Link>
                      </div>
                      <div className="promo-dots">
                        <i className="active" /><i /><i /><i />
                      </div>
                    </div>

                    <div className="phone-card phone-vault-card">
                      <div className="vault-row">
                        <span className="vault-title">
                          <strong>2care</strong>Vault
                        </span>
                        <span className="vault-badge">Ready</span>
                      </div>
                      <div className="vault-meta">
                        Upload | Track Vitals | Share
                      </div>
                    </div>

                    <div className="phone-card phone-mini-strip">
                      Health Checkup Timeline
                    </div>
                  </div>

                  <div className="phone-bottom-nav">
                    <div className="pnav-item">
                      <span className="pnav-plus">+<i className="pnav-dot" /></span>
                      <span>Upload</span>
                    </div>
                    <div className="pnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <span>Reports</span>
                    </div>
                    <div className="pnav-item">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                      </svg>
                      <span>Vitals</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Consumer Highlights Bar */}
        <section className="home-metrics-bar">
          <div className="clean-container">
            <div className="home-metrics-row">
              <div className="home-metric-item">
                <strong><span className="marker-highlight">100%</span></strong>
                <span>Private personal vault</span>
              </div>
              <span className="home-metric-divider" />
              <div className="home-metric-item">
                <strong>24×7</strong>
                <span>Access from any device</span>
              </div>
              <span className="home-metric-divider" />
              <div className="home-metric-item">
                <strong>10 MB</strong>
                <span>Per PDF or scan image</span>
              </div>
              <span className="home-metric-divider" />
              <div className="home-metric-item">
                <strong>1-Click</strong>
                <span>View-only doctor sharing</span>
              </div>
            </div>
          </div>
        </section>

        {/* Everything You Need — 4 Cards */}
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

        {/* How It Works — 3 Steps + Preview Card */}
        <section className="clean-band-white" id="how-it-works">
          <div className="clean-container">
            <div className="how-split">
              <div>
                <h2 className="home-section-title">How 2Care works</h2>
                <p className="home-section-sub">Get organized in three simple steps.</p>

                <div className="home-timeline">
                  <div className="home-timeline-step">
                    <span className="step-num">1</span>
                    <div>
                      <h3>Create your free account</h3>
                      <p>Register with your name and email to open your personal health wallet.</p>
                    </div>
                  </div>
                  <div className="home-timeline-step">
                    <span className="step-num">2</span>
                    <div>
                      <h3>Upload reports &amp; add vitals</h3>
                      <p>Save lab PDFs, scans, and prescriptions alongside readings like blood sugar or BP.</p>
                    </div>
                  </div>
                  <div className="home-timeline-step">
                    <span className="step-num">3</span>
                    <div>
                      <h3>Track trends &amp; share with doctors</h3>
                      <p>Review clear progress charts and share individual reports with view-only access.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="how-summary-card">
                <div className="how-summary-badge">Built for Families</div>
                <h3>No more digging through old folders before appointments</h3>
                <p>
                  Find your latest blood work, compare past readings, and pull up prescriptions in seconds — whether you are at home or at the clinic.
                </p>
                <div className="how-summary-tags">
                  <span>Blood Tests</span>
                  <span>X-Rays</span>
                  <span>MRI Scans</span>
                  <span>Prescriptions</span>
                  <span>Blood Sugar</span>
                  <span>Heart Rate</span>
                </div>
                <Link to="/register" className="btn btn-blue btn-lg" style={{ width: '100%' }}>
                  Create Your Free Wallet
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Peace of Mind */}
        <section className="clean-band-gray">
          <div className="clean-container">
            <div className="clean-section-head">
              <h2>Privacy and peace of mind</h2>
              <p>Designed around keeping your personal health history safe and under your control.</p>
            </div>

            <div className="trust-pillars-grid">
              {trustPillars.map((pillar) => (
                <div key={pillar.title} className="trust-pillar-card">
                  <span className="trust-pillar-icon">{pillar.icon}</span>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Common Questions (FAQ) */}
        <section className="clean-band-white" id="faq">
          <div className="clean-container">
            <div className="clean-section-head">
              <h2>Common questions</h2>
              <p>Quick answers about storing, tracking, and sharing your reports.</p>
            </div>

            <div className="home-faq-list">
              {faqs.map((item, idx) => (
                <div key={item.q} className="home-faq-item">
                  <button
                    type="button"
                    className="home-faq-q"
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span className="home-faq-toggle">{openFaq === idx ? '−' : '+'}</span>
                  </button>
                  {openFaq === idx && <p className="home-faq-a">{item.a}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final Call to Action Banner */}
        <section className="home-cta-section">
          <div className="clean-container">
            <div className="home-cta-card">
              <div>
                <h2>Ready to organize your health records?</h2>
                <p>Open your free 2Care Health Wallet in under a minute and keep every report within reach.</p>
              </div>
              <div className="home-cta-actions">
                <Link to="/register" className="btn btn-primary btn-lg">
                  Create Free Account
                </Link>
                <Link to="/login" className="btn btn-outline-light btn-lg">
                  Login
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Home;
