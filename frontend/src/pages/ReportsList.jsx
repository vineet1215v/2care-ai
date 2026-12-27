/**
 * Reports List Page
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { reportService } from '../services/reportService';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './ReportsList.css';

const ReportsList = () => {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const [reports, setReports] = useState([]);
  const [filters, setFilters] = useState({
    report_type: '',
    vital_type: '',
    start_date: '',
    end_date: ''
  });
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, [pagination.page]);

  const fetchReports = async (filtersOverride = filters, pageOverride = pagination.page) => {
    setLoading(true);
    try {
      const data = await reportService.getReports({ ...filtersOverride, page: pageOverride });
      setReports(data.reports);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const applyFilters = () => {
    fetchReports(filters, 1);
  };

  const clearFilters = () => {
    const empty = { report_type: '', vital_type: '', start_date: '', end_date: '' };
    setFilters(empty);
    fetchReports(empty, 1);
  };

  const handleDelete = async (reportId) => {
    if (!window.confirm('Are you sure you want to delete this report? This action cannot be undone.')) {
      return;
    }

    try {
      await reportService.deleteReport(reportId);
      fetchReports(); // Refresh list
    } catch (error) {
      alert('Error deleting report: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDownload = async (report) => {
    try {
      const response = await reportService.downloadReport(report.id);
      const rawExt = report.file_path ? report.file_path.split('.').pop().toLowerCase() : '';
      const ext = ['pdf', 'png', 'jpg', 'jpeg'].includes(rawExt)
        ? rawExt
        : (report.file_type === 'PDF' ? 'pdf' : 'jpg');
      const safeTitle = (report.title || 'report').replace(/[^a-zA-Z0-9._-]/g, '_');
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${safeTitle}.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert('Error downloading report: ' + (error.response?.data?.error || error.message));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <div className="page-container">
          <div className="page-header">
            <div>
              <h1 className="page-title">{isDoctor ? 'All Patient Records' : 'My Health Reports'}</h1>
              <p className="page-subtitle">
                {isDoctor
                  ? 'Review, filter, preview, and download medical reports across all patients'
                  : 'Search, filter, preview, and download all your stored medical documents'}
              </p>
            </div>
            <Link to="/reports/upload" className="btn btn-primary">+ Upload New Report</Link>
          </div>

        {/* Filter Bar */}
        <div className="filter-bar">
          <select name="report_type" value={filters.report_type} onChange={handleFilterChange}>
            <option value="">All Types</option>
            <option value="Blood Test">Blood Test</option>
            <option value="X-Ray">X-Ray</option>
            <option value="MRI">MRI</option>
            <option value="Prescription">Prescription</option>
            <option value="Other">Other</option>
          </select>

          <input
            type="date"
            name="start_date"
            value={filters.start_date}
            onChange={handleFilterChange}
            placeholder="Start Date"
          />

          <input
            type="date"
            name="end_date"
            value={filters.end_date}
            onChange={handleFilterChange}
            placeholder="End Date"
          />

          <input
            type="text"
            name="vital_type"
            value={filters.vital_type}
            onChange={handleFilterChange}
            placeholder="Filter by vital (e.g., Blood Sugar)"
          />

          <button onClick={applyFilters} className="btn btn-primary">Apply Filters</button>
          <button onClick={clearFilters} className="btn btn-secondary">Clear</button>
        </div>

        {/* Reports List */}
        {loading ? (
          <div className="loading">Loading reports...</div>
        ) : reports.length === 0 ? (
          <div className="empty-state">
            <p>No reports found. Upload your first report!</p>
            <Link to="/reports/upload" className="btn btn-primary">Upload Report</Link>
          </div>
        ) : (
          <>
            <div className="reports-grid">
              {reports.map(report => (
                <div key={report.id} className="report-card">
                  <div className="report-card-header">
                    <div className={`file-icon ${report.file_type === 'PDF' ? '' : 'image'}`}>
                      {report.file_type === 'PDF' ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                      )}
                    </div>
                    <span className="badge">{report.report_type}</span>
                  </div>

                  <h3 className="report-title">
                    <Link to={`/reports/${report.id}`}>{report.title}</Link>
                  </h3>

                  <div className="report-meta">
                    {isDoctor && report.patient_name && (
                      <div><strong>Patient:</strong> {report.patient_name}</div>
                    )}
                    <div>Date: {formatDate(report.report_date)}</div>
                    <div>{report.vitals_count || 0} vitals tracked</div>
                    {!isDoctor && !report.is_owner && (
                      <div className="shared-badge">Shared by {report.shared_by}</div>
                    )}
                  </div>

                  <div className="report-actions">
                    <Link to={`/reports/${report.id}`} className="btn btn-small btn-blue">View</Link>
                    <button
                      onClick={() => handleDownload(report)}
                      className="btn btn-small btn-secondary"
                    >
                      Download
                    </button>
                    {report.is_owner && (
                      <button
                        onClick={() => handleDelete(report.id)}
                        className="btn btn-small btn-danger"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.total_pages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                  disabled={pagination.page === 1}
                  className="btn btn-secondary"
                >
                  Previous
                </button>

                <span className="pagination-info">
                  Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
                </span>

                <button
                  onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                  disabled={pagination.page === pagination.total_pages}
                  className="btn btn-secondary"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      </main>
      <Footer />
    </div>
  );
};

export default ReportsList;
