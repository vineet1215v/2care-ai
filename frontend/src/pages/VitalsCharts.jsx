/**
 * Vitals Charts Page
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { vitalService } from '../services/vitalService';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './VitalsCharts.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const VitalsCharts = () => {
  const [vitalTypes, setVitalTypes] = useState([]);
  const [selectedVital, setSelectedVital] = useState('');
  const [trendData, setTrendData] = useState(null);
  const [filters, setFilters] = useState({
    start_date: '',
    end_date: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVitalTypes();
  }, []);

  useEffect(() => {
    if (selectedVital) {
      fetchTrendData();
    }
  }, [selectedVital]);

  const fetchVitalTypes = async () => {
    try {
      const data = await vitalService.getVitalTypes();
      setVitalTypes(data.vital_types);
      if (data.vital_types.length > 0) {
        setSelectedVital(data.vital_types[0].vital_type);
      }
    } catch (error) {
      console.error('Error fetching vital types:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrendData = async () => {
    if (!selectedVital) return;

    try {
      const data = await vitalService.getVitalTrends(selectedVital, filters);
      setTrendData(data);
    } catch (error) {
      console.error('Error fetching trend data:', error);
    }
  };

  const applyFilters = () => {
    fetchTrendData();
  };

  const clearFilters = () => {
    setFilters({ start_date: '', end_date: '' });
    setTimeout(fetchTrendData, 100);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getChartData = () => {
    if (!trendData || trendData.data.length === 0) {
      return null;
    }

    // Reverse data to show oldest to newest
    const reversedData = [...trendData.data].reverse();

    return {
      labels: reversedData.map(d => formatDate(d.recorded_at)),
      datasets: [
        {
          label: `${trendData.vital_type} (${reversedData[0]?.unit || ''})`,
          data: reversedData.map(d => d.value),
          borderColor: '#1268b1',
          backgroundColor: 'rgba(18, 104, 177, 0.1)',
          pointBackgroundColor: '#fcde00',
          pointBorderColor: '#1268b1',
          pointBorderWidth: 2,
          pointRadius: 5,
          tension: 0.35
        }
      ]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top'
      },
      title: {
        display: true,
        text: `${selectedVital} Over Time`
      },
      tooltip: {
        callbacks: {
          afterLabel: (context) => {
            const dataPoint = [...trendData.data].reverse()[context.dataIndex];
            return dataPoint.patient_name
              ? `${dataPoint.patient_name} — ${dataPoint.report_title}`
              : dataPoint.report_title;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: false
      }
    }
  };

  if (loading) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <div className="page-container">
            <div className="loading">Loading vitals...</div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (vitalTypes.length === 0) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <div className="page-container">
            <div className="page-header">
              <div>
                <h1 className="page-title">Vitals Trends</h1>
                <p className="page-subtitle">Monitor your health indicators over time</p>
              </div>
            </div>
            <div className="empty-state">
              <p>No vitals data available. Upload reports with vitals to see trends.</p>
              <Link to="/reports/upload" className="btn btn-primary">+ Upload Report</Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const chartData = getChartData();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Vitals Trends</h1>
            <p className="page-subtitle">Track blood sugar, blood pressure, heart rate, and more over time</p>
          </div>
        </div>

        {/* Vital Type Selector */}
        <div className="vitals-controls">
          <div className="form-group">
            <label>Select Vital Type</label>
            <select
              value={selectedVital}
              onChange={(e) => setSelectedVital(e.target.value)}
              className="vital-selector"
            >
              {vitalTypes.map(vt => (
                <option key={vt.vital_type} value={vt.vital_type}>
                  {vt.vital_type} ({vt.count} readings)
                </option>
              ))}
            </select>
          </div>

          <div className="date-filters">
            <input
              type="date"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              placeholder="Start Date"
            />
            <input
              type="date"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              placeholder="End Date"
            />
            <button onClick={applyFilters} className="btn btn-primary">Apply</button>
            <button onClick={clearFilters} className="btn btn-secondary">Clear</button>
          </div>
        </div>

        {/* Chart */}
        {chartData ? (
          <>
            <div className="chart-container">
              <Line data={chartData} options={chartOptions} />
            </div>

            {/* Statistics */}
            {trendData && (
              <div className="statistics-card">
                <h2>Statistics</h2>
                <div className="stats-grid-vitals">
                  <div className="stat-item">
                    <div className="stat-label">Minimum</div>
                    <div className="stat-value">
                      {trendData.statistics.min.toFixed(2)} {trendData.data[0]?.unit}
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Maximum</div>
                    <div className="stat-value">
                      {trendData.statistics.max.toFixed(2)} {trendData.data[0]?.unit}
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Average</div>
                    <div className="stat-value">
                      {trendData.statistics.average.toFixed(2)} {trendData.data[0]?.unit}
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Readings</div>
                    <div className="stat-value">{trendData.statistics.count}</div>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <p>No data available for the selected filters.</p>
          </div>
        )}
      </div>
      </main>
      <Footer />
    </div>
  );
};

export default VitalsCharts;
