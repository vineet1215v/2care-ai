/**
 * Report Detail Page
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { reportService } from '../services/reportService';
import { shareService, authService } from '../services/authService';
import Navbar from '../components/Navbar';
import './ReportDetail.css';

const ReportDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [sharedWith, setSharedWith] = useState([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [shareExpires, setShareExpires] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReportDetails();
  }, [id]);

  const fetchReportDetails = async () => {
    try {
      const reportData = await reportService.getReportById(id);
      setReport(reportData);

      if (reportData.is_owner) {
        const sharedData = await shareService.getSharedWith(id);
        setSharedWith(sharedData.shared_with);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this report? This action cannot be undone.')) {
      return;
    }

    try {
      await reportService.deleteReport(id);
      navigate('/reports');
    } catch (err) {
      alert('Error deleting report: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleShare = async () => {
    setError('');

    try {
      await shareService.shareReport(parseInt(id), shareEmail, shareExpires || null);
      setShowShareModal(false);
      setShareEmail('');
      setShareExpires('');
      fetchReportDetails(); // Refresh shared list
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to share report');
    }
  };

  const handleRevoke = async (shareId) => {
    if (!window.confirm('Are you sure you want to revoke access?')) {
      return;
    }

    try {
      await shareService.revokeAccess(shareId);
      fetchReportDetails(); // Refresh shared list
    } catch (err) {
      alert('Error revoking access: ' + (err.response?.data?.error || err.message));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const getDownloadUrl = () => {
    const token = localStorage.getItem('token');
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    return `${apiUrl}/reports/${id}/download?token=${token}`;
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="page-container">
          <div className="loading">Loading report...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Navbar />
        <div className="page-container">
          <div className="error-message">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="page-container">
        <div className="report-detail">
          <div className="report-header">
            <div>
              <h1 className="report-title">{report.title}</h1>
              <span className="badge">{report.report_type}</span>
              <div className="report-date">Report Date: {formatDate(report.report_date)}</div>
              {!report.is_owner && (
                <div className="owner-info">Owned by {report.owner_name}</div>
              )}
            </div>
          </div>

          <div className="report-content">
            {/* Left Column - File Preview */}
            <div className="preview-section">
              <h2>File Preview</h2>
              {report.file_type === 'PDF' ? (
                <iframe
                  src={getDownloadUrl()}
                  title="Report Preview"
                  className="pdf-preview"
                />
              ) : (
                <img
                  src={getDownloadUrl()}
                  alt="Report"
                  className="image-preview"
                />
              )}
              <a
                href={getDownloadUrl()}
                download
                className="btn btn-primary"
                style={{ marginTop: '1rem' }}
              >
                Download File
              </a>
            </div>

            {/* Right Column - Vitals and Actions */}
            <div className="info-section">
              {/* Vitals */}
              <div className="vitals-card">
                <h2>Vitals</h2>
                {report.vitals && report.vitals.length > 0 ? (
                  <ul className="vitals-list">
                    {report.vitals.map((vital) => (
                      <li key={vital.id}>
                        <strong>{vital.vital_type}:</strong> {vital.value} {vital.unit}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="no-vitals">No vitals recorded for this report</p>
                )}
              </div>

              {/* Actions (if owner) */}
              {report.is_owner && (
                <div className="actions-card">
                  <h2>Actions</h2>
                  <button
                    onClick={() => setShowShareModal(true)}
                    className="btn btn-primary full-width"
                  >
                    Share Report
                  </button>
                  <button
                    onClick={handleDelete}
                    className="btn btn-danger full-width"
                  >
                    Delete Report
                  </button>
                </div>
              )}

              {/* Shared With (if owner and has shares) */}
              {report.is_owner && sharedWith.length > 0 && (
                <div className="shared-card">
                  <h2>Shared With</h2>
                  <ul className="shared-list">
                    {sharedWith.map((share) => (
                      <li key={share.id}>
                        <div>
                          <strong>{share.full_name}</strong>
                          <div className="shared-email">{share.email}</div>
                          {share.expires_at && (
                            <div className="shared-expires">
                              Expires: {formatDate(share.expires_at)}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleRevoke(share.id)}
                          className="btn btn-small btn-danger"
                        >
                          Revoke
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Share Modal */}
        {showShareModal && (
          <div className="modal-overlay" onClick={() => setShowShareModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Share Report</h2>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={shareEmail}
                  onChange={(e) => setShareEmail(e.target.value)}
                  placeholder="Enter user's email"
                />
              </div>

              <div className="form-group">
                <label>Expiration Date (Optional)</label>
                <input
                  type="date"
                  value={shareExpires}
                  onChange={(e) => setShareExpires(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="modal-actions">
                <button onClick={handleShare} className="btn btn-primary">
                  Share
                </button>
                <button onClick={() => setShowShareModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportDetail;
