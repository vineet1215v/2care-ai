/**
 * Dashboard Page
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reportService } from '../services/reportService';
import { vitalService } from '../services/vitalService';
import Navbar from '../components/Navbar';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalReports: 0,
    latestUpload: null,
    totalVitals: 0
  });
  const [recentReports, setRecentReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch recent reports
      const reportsData = await reportService.getReports({ limit: 5 });
      setRecentReports(reportsData.reports);

      // Calculate stats
      const total = reportsData.pagination.total;
      const latest = reportsData.reports[0]?.uploaded_at || null;

      // Fetch vital types
      const vitalsData = await vitalService.getVitalTypes();

      setStats({
        totalReports: total,
        latestUpload: latest,
        totalVitals: vitalsData.vital_types.length
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="page-container">
          <div className="loading">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="page-container">
        <h1 className="page-title">Dashboard</h1>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Reports</div>
            <div className="stat-value">{stats.totalReports}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Latest Upload</div>
            <div className="stat-value-small">{formatDate(stats.latestUpload)}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Vital Types Tracked</div>
            <div className="stat-value">{stats.totalVitals}</div>
          </div>
        </div>

        {/* Recent Reports */}
        <div className="section">
          <div className="section-header">
            <h2>Recent Reports</h2>
            <Link to="/reports" className="btn btn-secondary">View All Reports</Link>
          </div>

          {recentReports.length === 0 ? (
            <div className="empty-state">
              <p>No reports yet. Upload your first report to get started!</p>
              <Link to="/reports/upload" className="btn btn-primary">Upload Report</Link>
            </div>
          ) : (
            <table className="reports-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Vitals</th>
                </tr>
              </thead>
              <tbody>
                {recentReports.map(report => (
                  <tr key={report.id}>
                    <td>
                      <Link to={`/reports/${report.id}`} className="report-link">
                        {report.title}
                      </Link>
                    </td>
                    <td>
                      <span className="badge">{report.report_type}</span>
                    </td>
                    <td>{formatDate(report.report_date)}</td>
                    <td>{report.vitals_count || 0} vitals</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <Link to="/reports/upload" className="action-card">
            <div className="action-icon">📤</div>
            <div className="action-title">Upload New Report</div>
            <div className="action-description">Add medical reports and vitals</div>
          </Link>

          <Link to="/vitals" className="action-card">
            <div className="action-icon">📊</div>
            <div className="action-title">View Vitals Trends</div>
            <div className="action-description">Track your health over time</div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
