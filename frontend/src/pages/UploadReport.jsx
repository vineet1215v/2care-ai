/**
 * Upload Report Page
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { reportService } from '../services/reportService';
import Navbar from '../components/Navbar';
import './UploadReport.css';

const UploadReport = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    report_type: 'Blood Test',
    report_date: new Date().toISOString().split('T')[0]
  });
  const [vitals, setVitals] = useState([]);
  const [showVitals, setShowVitals] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const vitalTypes = [
    'Blood Sugar',
    'Blood Pressure Systolic',
    'Blood Pressure Diastolic',
    'Heart Rate',
    'Weight',
    'Temperature',
    'Cholesterol',
    'Hemoglobin'
  ];

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Validate file size (10MB)
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError('File size exceeds 10MB limit');
        return;
      }

      // Validate file type
      const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(selectedFile.type)) {
        setError('Only PDF and image files allowed');
        return;
      }

      setFile(selectedFile);
      setError('');
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const addVital = () => {
    setVitals([...vitals, { vital_type: vitalTypes[0], value: '', unit: 'mg/dL' }]);
  };

  const removeVital = (index) => {
    setVitals(vitals.filter((_, i) => i !== index));
  };

  const updateVital = (index, field, value) => {
    const updated = [...vitals];
    updated[index][field] = value;
    setVitals(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    if (!formData.title || !formData.report_type || !formData.report_date) {
      setError('Please fill in all required fields');
      return;
    }

    // Validate vitals if any
    for (const vital of vitals) {
      if (!vital.value || !vital.unit) {
        setError('Please fill in all vital fields or remove empty vitals');
        return;
      }
    }

    setLoading(true);

    try {
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      uploadFormData.append('title', formData.title);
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

  return (
    <div>
      <Navbar />
      <div className="page-container">
        <h1 className="page-title">Upload New Report</h1>

        <form onSubmit={handleSubmit} className="upload-form">
          {/* File Upload Section */}
          <div className="form-section">
            <h2>Select File</h2>
            <div className="file-upload-zone">
              <input
                type="file"
                id="file-input"
                onChange={handleFileChange}
                accept=".pdf,image/*"
                style={{ display: 'none' }}
              />
              <label htmlFor="file-input" className="file-upload-label">
                {file ? (
                  <div className="file-selected">
                    <div className="file-icon">📄</div>
                    <div>{file.name}</div>
                    <div className="file-size">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); setFile(null); }}
                      className="remove-file"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="file-placeholder">
                    <div>📤</div>
                    <div>Click to browse or drag and drop</div>
                    <div className="file-hint">PDF or images only, max 10MB</div>
                  </div>
                )}
              </label>
            </div>
          </div>

          {/* Report Details Section */}
          <div className="form-section">
            <h2>Report Details</h2>

            <div className="form-group">
              <label htmlFor="title">Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Blood Test - Jan 2026"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="report_type">Report Type *</label>
              <select
                id="report_type"
                name="report_type"
                value={formData.report_type}
                onChange={handleInputChange}
                required
              >
                <option value="Blood Test">Blood Test</option>
                <option value="X-Ray">X-Ray</option>
                <option value="MRI">MRI</option>
                <option value="Prescription">Prescription</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="report_date">Report Date *</label>
              <input
                type="date"
                id="report_date"
                name="report_date"
                value={formData.report_date}
                onChange={handleInputChange}
                max={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
          </div>

          {/* Vitals Section */}
          <div className="form-section">
            <div className="section-header">
              <h2>Vitals (Optional)</h2>
              <button
                type="button"
                onClick={() => setShowVitals(!showVitals)}
                className="btn btn-secondary"
              >
                {showVitals ? 'Hide Vitals' : 'Add Vitals'}
              </button>
            </div>

            {showVitals && (
              <div className="vitals-list">
                {vitals.map((vital, index) => (
                  <div key={index} className="vital-row">
                    <select
                      value={vital.vital_type}
                      onChange={(e) => updateVital(index, 'vital_type', e.target.value)}
                    >
                      {vitalTypes.map(type => (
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
                      placeholder="Unit (e.g., mg/dL)"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => removeVital(index)}
                      className="btn btn-danger btn-small"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addVital}
                  className="btn btn-secondary"
                >
                  + Add Another Vital
                </button>
              </div>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          {/* Submit Section */}
          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Uploading...' : 'Upload Report'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadReport;
