/**
 * Report Detail Page
 * Fixed: authenticated blob fetch for PDF/Image preview & download (no broken ?token= URL),
 * safe report filename extension, and AI Metadata/Vitals Analysis card.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { reportService } from '../services/reportService';
import { shareService } from '../services/shareService';
import { analyzeUploadedReport } from '../services/clinicalService';
import ImageAnnotator from '../components/ImageAnnotator';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './ReportDetail.css';

const ReportDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewMime, setPreviewMime] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [sharedWith, setSharedWith] = useState([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [shareExpires, setShareExpires] = useState('');
  const [shareError, setShareError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [annotations, setAnnotations] = useState([]);
  const [activeAnnotationId, setActiveAnnotationId] = useState(null);

  const fetchReportDetails = useCallback(async () => {
    try {
      setError('');
      const reportData = await reportService.getReportById(id);
      setReport(reportData);

      if (reportData.is_owner) {
        const sharedData = await shareService.getSharedWith(id);
        setSharedWith(sharedData.shared_with || []);
      }

      if (reportData.file_type === 'IMAGE') {
        try {
          const annData = await reportService.getAnnotations(id);
          setAnnotations(annData.annotations || []);
        } catch {
          setAnnotations([]);
        }
      }

      // Fetch file preview using Authorization header (avoids 401 from ?token= URL)
      try {
        setPreviewError('');
        const fileRes = await reportService.downloadReport(id);
        const contentType =
          fileRes.headers?.['content-type'] ||
          (reportData.file_type === 'PDF' ? 'application/pdf' : 'image/jpeg');
        const blob = new Blob([fileRes.data], { type: contentType });
        const objectUrl = window.URL.createObjectURL(blob);
        setPreviewMime(contentType);
        setPreviewUrl((oldUrl) => {
          if (oldUrl) window.URL.revokeObjectURL(oldUrl);
          return objectUrl;
        });
      } catch (fileErr) {
        setPreviewError('Could not load file preview.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReportDetails();
  }, [fetchReportDetails]);

  useEffect(() => {
    return () => {
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleAddAnnotation = async (payload) => {
    const res = await reportService.addAnnotation(id, payload);
    setAnnotations((prev) => [...prev, res.annotation]);
    setActiveAnnotationId(res.annotation.id);
  };

  const handleDeleteAnnotation = async (annotationId) => {
    try {
      await reportService.deleteAnnotation(id, annotationId);
      setAnnotations((prev) => prev.filter((a) => a.id !== annotationId));
      if (activeAnnotationId === annotationId) setActiveAnnotationId(null);
    } catch (err) {
      alert('Error deleting marker: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleAnalyze = async () => {
    if (!report) return;
    setAnalyzing(true);
    const res = await analyzeUploadedReport({
      reportId: report.id,
      title: report.title,
      reportType: report.report_type,
      filePath: report.file_path || '',
      fileName: report.file_path ? report.file_path.split(/[/\\]/).pop() : '',
      vitals: report.vitals || []
    });
    setAnalysis(res);
    setAnalyzing(false);
  };

  const handleApplySuggestedMarkers = async () => {
    if (!analysis?.suggestedMarkers?.length) return;
    for (const marker of analysis.suggestedMarkers) {
      await handleAddAnnotation(marker);
    }
    setAnalysis((prev) => (prev ? { ...prev, suggestedMarkers: [] } : prev));
  };

  const getDownloadFilename = () => {
    if (!report) return 'report';
    const rawExt = report.file_path ? report.file_path.split('.').pop().toLowerCase() : '';
    const extMap = {
      'application/pdf': 'pdf',
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg'
    };
    const ext = ['pdf', 'png', 'jpg', 'jpeg'].includes(rawExt)
      ? rawExt
      : extMap[previewMime] || (report.file_type === 'PDF' ? 'pdf' : 'jpg');
    const safeTitle = (report.title || 'report').replace(/[^a-zA-Z0-9._-]/g, '_');
    return `${safeTitle}.${ext}`;
  };

  const handleDownload = async () => {
    if (previewUrl) {
      const link = document.createElement('a');
      link.href = previewUrl;
      link.setAttribute('download', getDownloadFilename());
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    try {
      const fileRes = await reportService.downloadReport(id);
      const url = window.URL.createObjectURL(new Blob([fileRes.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', getDownloadFilename());
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Error downloading report: ' + (err.response?.data?.error || err.message));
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
    setShareError('');

    try {
      await shareService.shareReport(parseInt(id, 10), shareEmail, shareExpires || null);
      setShowShareModal(false);
      setShareEmail('');
      setShareExpires('');
      fetchReportDetails();
    } catch (err) {
      setShareError(err.response?.data?.error || 'Failed to share report');
    }
  };

  const handleRevoke = async (shareId) => {
    if (!window.confirm('Are you sure you want to revoke access?')) {
      return;
    }

    try {
      await shareService.revokeAccess(shareId);
      fetchReportDetails();
    } catch (err) {
      alert('Error revoking access: ' + (err.response?.data?.error || err.message));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  if (loading) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <div className="page-container">
            <div className="loading">Loading report...</div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <div className="page-container">
            <div className="error-message">{error}</div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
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
                {previewError ? (
                  <div className="error-message">{previewError}</div>
                ) : !previewUrl ? (
                  <div className="loading">Loading preview...</div>
                ) : report.file_type === 'PDF' ? (
                  <iframe
                    src={previewUrl}
                    title="Report Preview"
                    className="pdf-preview"
                  />
                ) : (
                  <ImageAnnotator
                    src={previewUrl}
                    alt={report.title}
                    annotations={annotations}
                    onAdd={handleAddAnnotation}
                    onDelete={handleDeleteAnnotation}
                    activeId={activeAnnotationId}
                    onSelect={setActiveAnnotationId}
                  />
                )}
                <button
                  type="button"
                  onClick={handleDownload}
                  className="btn btn-primary"
                  style={{ marginTop: '1rem', alignSelf: 'flex-start' }}
                >
                  Download File
                </button>
              </div>

              {/* Right Column - Marked Issues, Analysis, Vitals and Actions */}
              <div className="info-section">
                {report.file_type === 'IMAGE' && (
                  <div className="vitals-card">
                    <h2>Marked Issues ({annotations.length})</h2>
                    {annotations.length === 0 ? (
                      <p className="no-vitals">
                        Click <strong>+ Mark Issue on Image</strong> to pin or draw a box around any area of interest.
                      </p>
                    ) : (
                      <ul className="ann-list">
                        {annotations.map((item, idx) => (
                          <li
                            key={item.id}
                            className={`ann-item mk-${(item.severity || 'High').toLowerCase()} ${activeAnnotationId === item.id ? 'is-selected' : ''}`}
                            onClick={() => setActiveAnnotationId(item.id)}
                          >
                            <span className="ann-num">{idx + 1}</span>
                            <div className="ann-body">
                              <div className="ann-title-row">
                                <strong>{item.label}</strong>
                                <span className="badge">{item.severity}</span>
                              </div>
                              {item.note && <p className="ann-note">{item.note}</p>}
                              <div className="ann-meta">
                                Marked by {item.author_role === 'doctor' ? 'Dr. ' : ''}{item.author_name || 'User'}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-danger btn-xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAnnotation(item.id);
                              }}
                              title="Remove marker"
                            >
                              ×
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* Report Issue Analysis Card */}
                <div className="vitals-card">
                  <h2>Quick Issue Review</h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 0 }}>
                    Summarize risk flags and recommended next steps from this report&apos;s category, title, and recorded vitals.
                  </p>
                  <button
                    type="button"
                    className="btn btn-blue full-width"
                    onClick={handleAnalyze}
                    disabled={analyzing}
                  >
                    {analyzing ? 'Analyzing report...' : 'Analyze Report'}
                  </button>

                  {analysis && (
                    <div style={{
                      marginTop: '12px',
                      padding: '12px',
                      borderRadius: '10px',
                      background: 'var(--care-sky)',
                      border: '1px solid var(--care-blue-border)',
                      fontSize: '13px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <strong>{analysis.summary}</strong>
                        <span className="badge badge-yellow">{analysis.priority}</span>
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>{analysis.recommendation}</div>
                      {analysis.flags && analysis.flags.length > 0 && (
                        <ul style={{ margin: '4px 0 0', paddingLeft: '18px', color: 'var(--text-primary)' }}>
                          {analysis.flags.map((flag, i) => (
                            <li key={i}>{flag}</li>
                          ))}
                        </ul>
                      )}
                      {report.file_type === 'IMAGE' && analysis.suggestedMarkers?.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-primary btn-small"
                          onClick={handleApplySuggestedMarkers}
                          style={{ marginTop: '6px' }}
                        >
                          Apply {analysis.suggestedMarkers.length} Highlight Marker(s) to Image
                        </button>
                      )}
                      <small style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
                        {analysis.note}
                      </small>
                    </div>
                  )}
                </div>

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
                      type="button"
                      onClick={() => { setShareError(''); setShowShareModal(true); }}
                      className="btn btn-primary full-width"
                    >
                      Share Report
                    </button>
                    <button
                      type="button"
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
                            type="button"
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

                {shareError && <div className="error-message">{shareError}</div>}

                <div className="modal-actions">
                  <button type="button" onClick={handleShare} className="btn btn-primary">
                    Share
                  </button>
                  <button type="button" onClick={() => setShowShareModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ReportDetail;
