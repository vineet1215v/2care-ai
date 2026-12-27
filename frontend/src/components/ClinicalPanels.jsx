/**
 * Interactive Clinical Intelligence Panels
 * - Disease Trajectory Forecasting
 * - Severity Prioritization (Irreversibility-Based Ranking)
 * - Time-Bound Treatment Recommendations (with Safety Checks & Doctor Approval)
 * - Hospital Digital Twin Resource Simulation
 */

import React, { useState, useEffect } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import {
  SYMPTOM_OPTIONS,
  runTrajectoryForecast,
  runHospitalTwinSimulation
} from '../services/clinicalService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

/* 1. Symptom-Based Disease Trajectory Panel */
export const TrajectoryPanel = () => {
  const [selectedSymptoms, setSelectedSymptoms] = useState([
    'Persistent Fever',
    'Elevated Heart Rate',
    'Shortness of Breath'
  ]);
  const [age, setAge] = useState(54);
  const [durationDays, setDurationDays] = useState(3);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((item) => item !== symptom) : [...prev, symptom]
    );
  };

  const handleForecast = async () => {
    if (selectedSymptoms.length === 0) return;
    setRunning(true);
    const data = await runTrajectoryForecast({
      symptoms: selectedSymptoms,
      age: Number(age),
      durationDays: Number(durationDays)
    });
    setResult(data);
    setRunning(false);
  };

  const lineData = result
    ? {
        labels: result.labels,
        datasets: [
          {
            label: 'Projected Risk Trajectory (%)',
            data: result.trajectory,
            borderColor: '#1268b1',
            backgroundColor: 'rgba(18, 104, 177, 0.12)',
            pointBackgroundColor: '#fcde00',
            pointBorderColor: '#1268b1',
            pointBorderWidth: 2,
            pointRadius: 5,
            tension: 0.35
          }
        ]
      }
    : null;

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' }
    },
    scales: {
      y: { min: 0, max: 100 }
    }
  };

  return (
    <div className="dash-card pg-panel">
      <div className="dash-section-head">
        <div>
          <h2>Disease Trajectory Forecasting</h2>
          <p>Select evolving symptoms to preview ranked conditions and short-term risk progression</p>
        </div>
        <span className="pg-note-pill">Clinician-reviewed</span>
      </div>

      <div className="pg-forecast-grid">
        <div className="pg-forecast-form">
          <div className="pg-label">Presenting Symptoms</div>
          <div className="pg-chip-wrap">
            {SYMPTOM_OPTIONS.map((symptom) => (
              <button
                key={symptom}
                type="button"
                className={`pg-symptom-chip ${selectedSymptoms.includes(symptom) ? 'active' : ''}`}
                onClick={() => toggleSymptom(symptom)}
              >
                {symptom}
              </button>
            ))}
          </div>

          <div className="pg-input-row">
            <div className="form-group">
              <label htmlFor="pg-age">Patient Age</label>
              <input
                id="pg-age"
                type="number"
                min="1"
                max="110"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="pg-dur">Duration (days)</label>
              <input
                id="pg-dur"
                type="number"
                min="1"
                max="30"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
              />
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleForecast}
            disabled={running || selectedSymptoms.length === 0}
            style={{ width: '100%' }}
          >
            {running ? 'Analyzing trajectory...' : 'Run Trajectory Forecast'}
          </button>
        </div>

        <div className="pg-forecast-output">
          {!result ? (
            <div className="pg-empty-box">
              <strong>Ready to analyze</strong>
              <p>Select one or more symptoms and click <em>Run Trajectory Forecast</em> to view likely conditions and a 24-hour progression curve.</p>
            </div>
          ) : (
            <>
              <div className="pg-risk-banner">
                <div>
                  <span className="pg-risk-label">Estimated Trajectory Risk</span>
                  <strong className={`pg-risk-val sev-${result.riskLevel.toLowerCase()}`}>
                    {result.riskLevel} Priority
                  </strong>
                </div>
                <span className="badge badge-yellow">{result.windowText}</span>
              </div>

              <div className="pg-cond-list">
                {result.conditions.map((cond) => (
                  <div key={cond.name} className="pg-cond-item">
                    <div className="pg-cond-head">
                      <strong>{cond.name}</strong>
                      <span>{cond.confidence}%</span>
                    </div>
                    <div className="pg-bar-track">
                      <span style={{ width: `${cond.confidence}%` }} />
                    </div>
                    <small>{cond.driver}</small>
                  </div>
                ))}
              </div>

              <div className="pg-chart-box">
                <Line data={lineData} options={lineOptions} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* 2. Severity Prioritization Queue (Irreversibility-Based Ranking) */
export const SeverityQueuePanel = ({ queue, onUpdateStatus }) => {
  return (
    <div className="dash-card pg-panel">
      <div className="dash-section-head">
        <div>
          <h2>Severity Prioritization Queue</h2>
          <p>Ranked dynamically by estimated time to critical deterioration</p>
        </div>
        <span className="dash-pill-badge">Active Cases : {queue.length}</span>
      </div>

      <div className="table-wrap">
        <table className="reports-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Primary Concern</th>
              <th>Severity</th>
              <th>Intervention Window</th>
              <th>Key Signal</th>
              <th>Clinician Decision</th>
            </tr>
          </thead>
          <tbody>
            {queue.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong style={{ color: 'var(--text-primary)' }}>{item.patient}</strong>
                  <div className="pg-sub-id">{item.id}</div>
                </td>
                <td>
                  {item.concern}
                  <div className="pg-sub-id">Confidence: {item.confidence}%</div>
                </td>
                <td>
                  <span className={`sev-pill sev-${item.severity.toLowerCase()}`}>
                    {item.severity} • {item.score}
                  </span>
                </td>
                <td>
                  <strong style={{ color: 'var(--care-blue)' }}>{item.timeWindow}</strong>
                </td>
                <td>{item.signal}</td>
                <td>
                  {item.status === 'Approved' ? (
                    <span className="vitals-pill">Approved ✓</span>
                  ) : (
                    <div className="pg-row-actions">
                      <button
                        type="button"
                        className="btn btn-blue btn-xs"
                        onClick={() => onUpdateStatus(item.id, 'Approved')}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => onUpdateStatus(item.id, 'Deferred')}
                      >
                        Hold
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* 3. Time-Bound Treatment Recommendations Panel */
export const RecommendationsPanel = ({ recommendations, onDecision }) => {
  return (
    <div className="dash-card pg-panel">
      <div className="dash-section-head">
        <div>
          <h2>Time-Bound Care Recommendations</h2>
          <p>Safety-checked next steps with intervention windows and delay consequences</p>
        </div>
        <span className="pg-note-pill">Doctor approval required</span>
      </div>

      <div className="pg-rec-grid">
        {recommendations.map((rec) => (
          <div key={rec.id} className="pg-rec-card">
            <div className="pg-rec-top">
              <div>
                <span className="pg-sub-id">{rec.guideline}</span>
                <h3>{rec.patient}</h3>
              </div>
              <span className="badge badge-yellow">{rec.window}</span>
            </div>

            <p className="pg-rec-action">{rec.action}</p>

            <div className="pg-rec-delay">
              <strong>If delayed:</strong> {rec.delayRisk}
            </div>

            <div className="pg-safety-line">
              ✓ {rec.safetyCheck}
            </div>

            <div className="pg-rec-foot">
              {rec.decision === 'approved' ? (
                <span className="vitals-pill">Clinician Approved ✓</span>
              ) : rec.decision === 'deferred' ? (
                <span className="badge">Held for review</span>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-blue btn-small"
                    onClick={() => onDecision(rec.id, 'approved')}
                  >
                    Approve Action
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-small"
                    onClick={() => onDecision(rec.id, 'deferred')}
                  >
                    Hold
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 4. Hospital Resource Digital Twin Simulation Panel */
export const HospitalTwinPanel = () => {
  const [inflowBoost, setInflowBoost] = useState(20);
  const [icuBeds, setIcuBeds] = useState(40);
  const [staffOnDuty, setStaffOnDuty] = useState(28);
  const [sim, setSim] = useState({
    currentIcu: 28,
    currentVent: 16,
    currentWard: 94,
    projectedIcu: 34,
    projectedVent: 19,
    projectedWard: 108,
    icuOccPct: 85,
    staffRatio: 1.2,
    status: 'High Load',
    recommendation: 'Prepare step-down beds and monitor ventilator allocation closely.'
  });

  useEffect(() => {
    let active = true;
    runHospitalTwinSimulation({ inflowBoost, icuBeds, staffOnDuty }).then((data) => {
      if (active && data) setSim(data);
    });
    return () => { active = false; };
  }, [inflowBoost, icuBeds, staffOnDuty]);

  const {
    currentIcu,
    currentVent,
    currentWard,
    projectedIcu,
    projectedVent,
    projectedWard,
    icuOccPct,
    staffRatio,
    status,
    recommendation
  } = sim;

  const barData = {
    labels: ['ICU Beds', 'Ventilators', 'General Ward'],
    datasets: [
      {
        label: 'Current Demand',
        data: [currentIcu, currentVent, currentWard],
        backgroundColor: '#a9cbec',
        borderRadius: 6
      },
      {
        label: 'Projected Demand',
        data: [projectedIcu, projectedVent, projectedWard],
        backgroundColor: icuOccPct >= 95 ? '#c62828' : '#1268b1',
        borderRadius: 6
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top' } },
    scales: { y: { beginAtZero: true } }
  };

  return (
    <div className="dash-card pg-panel">
      <div className="dash-section-head">
        <div>
          <h2>Hospital Resource Simulation</h2>
          <p>Adjust expected inflow and capacity to anticipate ICU beds, equipment, and staffing bottlenecks</p>
        </div>
        <span className={`sev-pill ${icuOccPct >= 95 ? 'sev-critical' : icuOccPct >= 80 ? 'sev-high' : 'sev-moderate'}`}>
          {status}
        </span>
      </div>

      <div className="pg-twin-grid">
        <div className="pg-twin-controls">
          <div className="pg-slider-group">
            <div className="pg-slider-head">
              <label htmlFor="sl-inflow">Expected Patient Inflow</label>
              <strong>+{inflowBoost}%</strong>
            </div>
            <input
              id="sl-inflow"
              type="range"
              min="0"
              max="60"
              value={inflowBoost}
              onChange={(e) => setInflowBoost(Number(e.target.value))}
            />
          </div>

          <div className="pg-slider-group">
            <div className="pg-slider-head">
              <label htmlFor="sl-icu">Available ICU Beds</label>
              <strong>{icuBeds} beds</strong>
            </div>
            <input
              id="sl-icu"
              type="range"
              min="20"
              max="80"
              value={icuBeds}
              onChange={(e) => setIcuBeds(Number(e.target.value))}
            />
          </div>

          <div className="pg-slider-group">
            <div className="pg-slider-head">
              <label htmlFor="sl-staff">On-Duty Critical Care Staff</label>
              <strong>{staffOnDuty} staff</strong>
            </div>
            <input
              id="sl-staff"
              type="range"
              min="12"
              max="50"
              value={staffOnDuty}
              onChange={(e) => setStaffOnDuty(Number(e.target.value))}
            />
          </div>

          <div className="pg-twin-summary">
            <div>
              <span>Projected ICU Load</span>
              <strong style={{ color: icuOccPct >= 95 ? 'var(--care-red)' : 'var(--care-blue)' }}>
                {icuOccPct}% ({projectedIcu}/{icuBeds})
              </strong>
            </div>
            <div>
              <span>ICU Patients per Staff</span>
              <strong>{staffRatio} : 1</strong>
            </div>
          </div>

          <div className="pg-twin-advice">
            <strong>Recommended Action:</strong> {recommendation}
          </div>
        </div>

        <div className="pg-chart-box pg-chart-tall">
          <Bar data={barData} options={barOptions} />
        </div>
      </div>
    </div>
  );
};
