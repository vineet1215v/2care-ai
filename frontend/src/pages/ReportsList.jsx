/**
 * Reports List Page
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reportService } from '../services/reportService';
import Navbar from '../components/Navbar';
import './ReportsList.css';

const ReportsList = () => {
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

  const fetchReports = async () => {
    setLoading(true);
    try {
      const data = await reportService.getReports({ ...filters, page: pagination.page });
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
    setPagination({ ...pagination, page: 1 });
    fetchReports();
  };

  const clearFilters = () => {
    setFilters({ report_type: '', vital_type: '', start_date: '', end_date: '' });
    setPagination({ ...pagination, page: 1 });
    setTimeout(fetchReports, 100);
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

  const handleDownload = async (reportId, title) => {
    try {
      const response = await reportService.downloadReport(reportId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${title}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      alert('Error downloading report: ' + (error.response?.data?.error || error.message));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div>
      <Navbar />
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Health Reports</h1>
          <Link to="/reports/upload" className="btn btn-primary">Upload New Report</Link>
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
                    <div className="file-icon">{report.file_type === 'PDF' ? '📄' : '🖼️'}</div>
                    <span className="badge">{report.report_type}</span>
                  </div>

                  <h3 className="report-title">
                    <Link to={`/reports/${report.id}`}>{report.title}</Link>
                  </h3>

                  <div className="report-meta">
                    <div>Date: {formatDate(report.report_date)}</div>
                    <div>{report.vitals_count || 0} vitals tracked</div>
                    {!report.is_owner && (
                      <div className="shared-badge">Shared by {report.shared_by}</div>
                    )}
                  </div>

                  <div className="report-actions">
                    <Link to={`/reports/${report.id}`} className="btn btn-small">View</Link>
                    <button
                      onClick={() => handleDownload(report.id, report.title)}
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
    </div>
  );
};

export default ReportsList;
