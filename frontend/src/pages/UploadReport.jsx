/**
 * Upload Report Page — Production-grade Care-themed Upload Experience
 * Features: active drag-and-drop, live image preview, category pill selector,
 * quick-add vital presets, sticky readiness checklist, and instant redirect to
 * Report Detail (where Issue Marking & AI Review are ready).
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { reportService } from '../services/reportService';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './UploadReport.css';

const REPORT_TYPES = ['Blood Test', 'X-Ray', 'MRI', 'Prescription', 'Other'];

const VITAL_DEFAULTS = {
  'Blood Sugar': 'mg/dL',
  'Blood Pressure Systolic': 'mmHg',
  'Blood Pressure Diastolic': 'mmHg',
  'Heart Rate': 'bpm',
  Weight: 'kg',
  Temperature: '°C',
  Cholesterol: 'mg/dL',
  Hemoglobin: 'g/dL'
};

const QUICK_VITALS = ['Blood Sugar', 'Blood Pressure Systolic', 'Heart Rate', 'Hemoglobin', 'Temperature', 'Weight'];

const UploadReport = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    report_type: 'Blood Test',
    report_date: new Date().toISOString().split('T')[0]
  });
  const [vitals, setVitals] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const suggestTitleFromFile = (filename) => {
    const base = filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
    return base ? base.charAt(0).toUpperCase() + base.slice(1) : '';
  };

  const validateAndSetFile = (selectedFile) => {
    if (!selectedFile) return;

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10 MB limit.');
      return;
    }

    const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(selectedFile.type)) {
      setError('Only PDF, JPG, and PNG files are supported.');
      return;
    }

    setFile(selectedFile);
    setError('');

    if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    if (selectedFile.type.startsWith('image/')) {
      setPreviewUrl(window.URL.createObjectURL(selectedFile));
    } else {
      setPreviewUrl(null);
    }

    setFormData((prev) => ({
      ...prev,
      title: prev.title.trim() ? prev.title : suggestTitleFromFile(selectedFile.name)
    }));
  };

  const clearFile = () => {
    if (previewUrl) window.URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFile(null);
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    validateAndSetFile(e.dataTransfer?.files?.[0]);
  };

  const addVital = (type = 'Blood Sugar') => {
    setVitals((prev) => [
      ...prev,
      { vital_type: type, value: '', unit: VITAL_DEFAULTS[type] || 'mg/dL' }
    ]);
  };

  const removeVital = (index) => {
    setVitals((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVital = (index, field, value) => {
    setVitals((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const next = { ...row, [field]: value };
        if (field === 'vital_type' && VITAL_DEFAULTS[value]) {
          next.unit = VITAL_DEFAULTS[value];
        }
        return next;
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please select or drop a medical report file to upload.');
      return;
    }

    if (!formData.title.trim() || !formData.report_type || !formData.report_date) {
      setError('Please fill in the report title, category, and date.');
      return;
    }

    for (const vital of vitals) {
      if (!vital.value || !vital.unit.trim()) {
        setError('Please fill in all vital values and units, or remove empty rows.');
        return;
      }
    }

    setLoading(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      uploadFormData.append('title', formData.title.trim());
      uploadFormData.append('report_type', formData.report_type);
      uploadFormData.append('report_date', formData.report_date);
      if (vitals.length > 0) {
        uploadFormData.append('vitals', JSON.stringify(vitals));
      }

      const response = await reportService.uploadReport(uploadFormData);
      navigate(`/reports/${response.report.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isImage = file?.type?.startsWith('image/');
  const readyFile = Boolean(file);
  const readyTitle = Boolean(formData.title.trim());
  const readyMeta = Boolean(formData.report_type && formData.report_date);
  const completedVitals = vitals.filter((v) => v.value && v.unit.trim()).length;

  return (
    <div className="app-shell">
      <Navbar />

      <main className="app-main">
        <div className="page-container">
          <div className="upload-header">
            <div>
              <Link to="/reports" className="upload-back-link">← Back to Reports</Link>
              <h1 className="page-title">Upload Medical Report</h1>
              <p className="page-subtitle">
                Add lab reports, X-rays, MRI scans, or prescriptions with optional vitals tracking.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="upload-layout">
            {/* Left Main Column */}
            <div className="upload-main">
              {/* Step 1: File Drop Zone */}
              <div className="form-section">
                <div className="step-title-row">
                  <span className="step-pill">1</span>
                  <h2>Select Report File</h2>
                </div>

                {!file ? (
                  <div
                    className={`file-upload-zone ${isDragging ? 'is-dragging' : ''}`}
                    onDragEnter={handleDragEnter}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      id="file-input"
                      onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                      accept=".pdf,.jpg,.jpeg,.png"
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="file-input" className="file-upload-label">
                      <div className="upload-zone-icon">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                      </div>
                      <div className="drop-primary">
                        {isDragging ? 'Drop your file right here' : 'Drag & drop your file, or click to browse'}
                      </div>
                      <div className="drop-formats">
                        <span>PDF</span>
                        <span>JPG</span>
                        <span>PNG</span>
                        <span className="fmt-limit">Max 10 MB</span>
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="selected-file-card">
                    <div className="selected-preview-box">
                      {isImage && previewUrl ? (
                        <img src={previewUrl} alt="Selected report preview" className="selected-thumb" />
                      ) : (
                        <div className="selected-pdf-badge">PDF</div>
                      )}
                    </div>

                    <div className="selected-file-info">
                      <strong className="selected-file-name">{file.name}</strong>
                      <span className="selected-file-meta">
                        {isImage ? 'Image' : 'PDF Document'} • {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                      <div className="selected-file-actions">
                        <label htmlFor="file-replace" className="btn btn-secondary btn-xs">
                          Replace File
                        </label>
                        <input
                          type="file"
                          id="file-replace"
                          onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                          accept=".pdf,.jpg,.jpeg,.png"
                          style={{ display: 'none' }}
                        />
                        <button type="button" onClick={clearFile} className="btn btn-danger btn-xs">
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Report Details */}
              <div className="form-section">
                <div className="step-title-row">
                  <span className="step-pill">2</span>
                  <h2>Report Details</h2>
                </div>

                <div className="form-group">
                  <label htmlFor="title">Report Title *</label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Chest X-Ray or Annual Blood Test"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Report Category *</label>
                  <div className="category-pill-group">
                    {REPORT_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        className={`cat-select-pill ${formData.report_type === type ? 'active' : ''}`}
                        onClick={() => setFormData({ ...formData, report_type: type })}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group" style={{ maxWidth: '280px' }}>
                  <label htmlFor="report_date">Report Date *</label>
                  <input
                    type="date"
                    id="report_date"
                    name="report_date"
                    value={formData.report_date}
                    onChange={(e) => setFormData({ ...formData, report_date: e.target.value })}
                    max={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
              </div>

              {/* Step 3: Optional Vitals */}
              <div className="form-section">
                <div className="step-title-row">
                  <span className="step-pill">3</span>
                  <h2>Attach Vitals <span className="optional-tag">Optional</span></h2>
                </div>

                <p className="vitals-helper">
                  Tap a quick preset to record health readings with this report and automatically plot trends over time.
                </p>

                <div className="vital-presets">
                  {QUICK_VITALS.map((type) => (
                    <button
                      key={type}
                      type="button"
                      className="vital-preset-chip"
                      onClick={() => addVital(type)}
                    >
                      + {type.replace('Blood Pressure Systolic', 'BP Systolic')}
                    </button>
                  ))}
                </div>

                {vitals.length > 0 && (
                  <div className="vitals-list">
                    {vitals.map((vital, index) => (
                      <div key={index} className="vital-row">
                        <select
                          value={vital.vital_type}
                          onChange={(e) => updateVital(index, 'vital_type', e.target.value)}
                        >
                          {Object.keys(VITAL_DEFAULTS).map((type) => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>

                        <input
                          type="number"
                          step="0.01"
                          value={vital.value}
                          onChange={(e) => updateVital(index, 'value', e.target.value)}
                          placeholder="Value"
                          required
                        />

                        <input
                          type="text"
                          value={vital.unit}
                          onChange={(e) => updateVital(index, 'unit', e.target.value)}
                          placeholder="Unit"
                          required
                        />

                        <button
                          type="button"
                          onClick={() => removeVital(index)}
                          className="btn btn-danger btn-small"
                          title="Remove vital"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {error && <div className="error-message">{error}</div>}
            </div>

            {/* Right Sticky Summary Sidebar */}
            <aside className="upload-sidebar">
              <div className="summary-card">
                <h3>Upload Checklist</h3>

                <ul className="checklist-items">
                  <li className={readyFile ? 'done' : ''}>
                    <span className="chk-dot">{readyFile ? '✓' : '1'}</span>
                    <span>{readyFile ? file.name : 'Select PDF or image file'}</span>
                  </li>
                  <li className={readyTitle ? 'done' : ''}>
                    <span className="chk-dot">{readyTitle ? '✓' : '2'}</span>
                    <span>{readyTitle ? formData.title : 'Add a clear report title'}</span>
                  </li>
                  <li className={readyMeta ? 'done' : ''}>
                    <span className="chk-dot">{readyMeta ? '✓' : '3'}</span>
                    <span>{formData.report_type} • {formData.report_date}</span>
                  </li>
                  <li className={completedVitals > 0 ? 'done' : ''}>
                    <span className="chk-dot">{completedVitals > 0 ? '✓' : '○'}</span>
                    <span>
                      {completedVitals > 0
                        ? `${completedVitals} vital reading(s) attached`
                        : 'Optional vitals (none added)'}
                    </span>
                  </li>
                </ul>

                <div className="summary-tip">
                  <strong>Next after upload:</strong> Open your report immediately to run quick AI analysis and mark any areas on uploaded images.
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={loading}
                  style={{ width: '100%' }}
                >
                  {loading ? 'Uploading report...' : 'Upload & Open Report'}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/reports')}
                  className="btn btn-secondary"
                  style={{ width: '100%', marginTop: '10px' }}
                  disabled={loading}
                >
                  Cancel
                </button>

                {loading && (
                  <div className="upload-progress-track" aria-hidden="true">
                    <span className="upload-progress-bar" />
                  </div>
                )}
              </div>
            </aside>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default UploadReport;
