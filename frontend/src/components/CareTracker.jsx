/**
 * Patient Medicine Schedule, AI Medicine Guide & Daily Check-in Notifications
 * Includes browser desktop notification reminders when permitted while open.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { careService } from '../services/careService';
import { fetchMedicineSuggestions } from '../services/clinicalService';
import './CareTracker.css';

const SLOTS = ['Morning', 'Afternoon', 'Evening', 'Night'];
const DEFAULT_TIMES = { Morning: '08:00', Afternoon: '14:00', Evening: '18:00', Night: '21:00' };

const CareTracker = ({ defaultIssue = '', vitalTypes = [] }) => {
  const [medications, setMedications] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [checkedInToday, setCheckedInToday] = useState(true);
  const [loading, setLoading] = useState(true);

  // Check-in form state
  const [checkinIssue, setCheckinIssue] = useState(defaultIssue || 'Current Health Issue');
  const [checkinNote, setCheckinNote] = useState('');
  const [submittingCheckin, setSubmittingCheckin] = useState(false);

  // Add Medicine form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMed, setNewMed] = useState({
    issue_name: defaultIssue || '',
    medicine_name: '',
    dosage: '',
    timing_slot: 'Morning',
    reminder_time: '08:00',
    food_instruction: 'After food',
    notes: ''
  });

  // AI Medicine Guide state
  const [aiIssue, setAiIssue] = useState(defaultIssue || '');
  const [aiGuide, setAiGuide] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Browser notification permission state
  const [notifStatus, setNotifStatus] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const firedRef = useRef(new Set());

  const loadCareData = useCallback(async () => {
    try {
      const [medRes, chkRes] = await Promise.all([
        careService.getMedications(),
        careService.getCheckins()
      ]);
      setMedications(medRes.medications || []);
      setCheckins(chkRes.checkins || []);
      setCheckedInToday(Boolean(chkRes.checkedInToday));
    } catch (error) {
      console.error('Error loading care data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCareData();
  }, [loadCareData]);

  // Check every 30s for due medication reminders & daily check-in notification
  useEffect(() => {
    if (notifStatus !== 'granted' || typeof Notification === 'undefined') return undefined;

    const tick = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = now.toISOString().split('T')[0];

      medications.forEach((med) => {
        const key = `med-${med.id}-${todayKey}-${hhmm}`;
        if (med.reminder_time === hhmm && med.today_status !== 'taken' && !firedRef.current.has(key)) {
          firedRef.current.add(key);
          new Notification(`Medicine Reminder — ${med.medicine_name}`, {
            body: `Time for ${med.dosage} (${med.food_instruction}) for ${med.issue_name}.`
          });
        }
      });

      const chkKey = `chk-${todayKey}`;
      if (!checkedInToday && !firedRef.current.has(chkKey)) {
        firedRef.current.add(chkKey);
        new Notification('Daily Health Check-in', {
          body: 'How is your health issue today? Open 2Care to log whether it improved, stayed the same, or worsened.'
        });
      }
    };

    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [medications, checkedInToday, notifStatus]);

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      new Notification('2Care Reminders Enabled', {
        body: 'We will remind you at your scheduled medicine times and for daily health check-ins.'
      });
    }
  };

  const handleCheckin = async (status) => {
    setSubmittingCheckin(true);
    try {
      await careService.submitCheckin({
        issue_name: checkinIssue.trim() || 'General Health',
        status,
        note: checkinNote.trim()
      });
      setCheckinNote('');
      await loadCareData();
    } catch (error) {
      alert('Could not save check-in: ' + (error.response?.data?.error || error.message));
    } finally {
      setSubmittingCheckin(false);
    }
  };

  const handleAddMedication = async (e) => {
    e.preventDefault();
    try {
      await careService.addMedication(newMed);
      setNewMed({
        issue_name: '',
        medicine_name: '',
        dosage: '',
        timing_slot: 'Morning',
        reminder_time: '08:00',
        food_instruction: 'After food',
        notes: ''
      });
      setShowAddForm(false);
      await loadCareData();
    } catch (error) {
      alert('Could not save medicine: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleAddSuggested = async (item) => {
    try {
      await careService.addMedication({
        issue_name: aiGuide.issue,
        medicine_name: item.medicine_name,
        dosage: item.dosage,
        timing_slot: item.timing_slot,
        reminder_time: item.reminder_time,
        food_instruction: item.food_instruction,
        source: 'ai_suggestion',
        notes: item.notes
      });
      await loadCareData();
    } catch (error) {
      alert('Could not add suggestion: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleToggleTaken = async (med) => {
    const nextStatus = med.today_status === 'taken' ? 'skipped' : 'taken';
    try {
      await careService.logDose(med.id, nextStatus);
      await loadCareData();
    } catch (error) {
      alert('Could not update dose status: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteMed = async (medId) => {
    if (!window.confirm('Remove this medicine from your schedule?')) return;
    try {
      await careService.deleteMedication(medId);
      await loadCareData();
    } catch (error) {
      alert('Could not remove medicine: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleGetAiGuide = async (e) => {
    e.preventDefault();
    if (!aiIssue.trim()) return;
    setAiLoading(true);
    const vitalsPayload = vitalTypes.map((vt) => ({
      vital_type: vt.vital_type,
      value: vt.latest_value,
      unit: vt.latest_unit
    }));
    const res = await fetchMedicineSuggestions({
      issue: aiIssue.trim(),
      vitals: vitalsPayload
    });
    setAiGuide(res);
    setAiLoading(false);
  };

  const takenCount = medications.filter((m) => m.today_status === 'taken').length;

  if (loading) return null;

  return (
    <div className="care-tracker-stack">
      {/* Daily Health Check-in Notification Banner */}
      {!checkedInToday ? (
        <div className="checkin-banner">
          <div className="checkin-banner-head">
            <span className="checkin-bell" aria-hidden="true">🔔</span>
            <div>
              <h3>Daily Health Check-in</h3>
              <p>How is your health issue feeling today compared to yesterday?</p>
            </div>
          </div>

          <div className="checkin-controls">
            <input
              type="text"
              value={checkinIssue}
              onChange={(e) => setCheckinIssue(e.target.value)}
              placeholder="Health issue (e.g., Fever & cough)"
            />
            <input
              type="text"
              value={checkinNote}
              onChange={(e) => setCheckinNote(e.target.value)}
              placeholder="Optional note (e.g., less pain today)"
            />
          </div>

          <div className="checkin-btn-row">
            <button
              type="button"
              className="chk-btn chk-improved"
              disabled={submittingCheckin}
              onClick={() => handleCheckin('Improved')}
            >
              Improved
            </button>
            <button
              type="button"
              className="chk-btn chk-same"
              disabled={submittingCheckin}
              onClick={() => handleCheckin('Same')}
            >
              Same
            </button>
            <button
              type="button"
              className="chk-btn chk-worse"
              disabled={submittingCheckin}
              onClick={() => handleCheckin('Worse')}
            >
              Worse
            </button>
          </div>
        </div>
      ) : (
        <div className="checkin-done-bar">
          <span>
            ✓ Today&apos;s check-in logged:{' '}
            <strong>{checkins[0]?.status}</strong> ({checkins[0]?.issue_name})
          </span>
          <button
            type="button"
            className="text-btn-link is-blue"
            onClick={() => setCheckedInToday(false)}
          >
            Update check-in
          </button>
        </div>
      )}

      {/* Medicines, Timed Reminders & AI Guidance Card */}
      <div className="dash-card">
        <div className="dash-section-head">
          <div>
            <h2>My Medicines &amp; Reminders</h2>
            <p>
              {medications.length > 0
                ? `${takenCount} of ${medications.length} doses taken today`
                : 'Add prescribed medicines or explore an educational timing guide'}
            </p>
          </div>

          <div className="med-head-actions">
            {notifStatus === 'default' && (
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={handleEnableNotifications}
              >
                Enable Reminders
              </button>
            )}
            {notifStatus === 'granted' && (
              <span className="vitals-pill">Alerts On ✓</span>
            )}
            <button
              type="button"
              className="btn btn-primary btn-small"
              onClick={() => setShowAddForm((v) => !v)}
            >
              {showAddForm ? 'Close Form' : '+ Add Medicine'}
            </button>
          </div>
        </div>

        {/* Manual Add Prescribed Medicine Form */}
        {showAddForm && (
          <form className="med-add-form" onSubmit={handleAddMedication}>
            <div className="med-form-grid">
              <div className="form-group">
                <label>Health Issue *</label>
                <input
                  type="text"
                  value={newMed.issue_name}
                  onChange={(e) => setNewMed({ ...newMed, issue_name: e.target.value })}
                  placeholder="e.g., Fever, Blood Pressure"
                  required
                />
              </div>
              <div className="form-group">
                <label>Medicine Name *</label>
                <input
                  type="text"
                  value={newMed.medicine_name}
                  onChange={(e) => setNewMed({ ...newMed, medicine_name: e.target.value })}
                  placeholder="e.g., Prescribed tablet"
                  required
                />
              </div>
              <div className="form-group">
                <label>Dosage *</label>
                <input
                  type="text"
                  value={newMed.dosage}
                  onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                  placeholder="e.g., 1 tablet"
                  required
                />
              </div>
              <div className="form-group">
                <label>Slot</label>
                <select
                  value={newMed.timing_slot}
                  onChange={(e) =>
                    setNewMed({
                      ...newMed,
                      timing_slot: e.target.value,
                      reminder_time: DEFAULT_TIMES[e.target.value] || '08:00'
                    })
                  }
                >
                  {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Reminder Time</label>
                <input
                  type="time"
                  value={newMed.reminder_time}
                  onChange={(e) => setNewMed({ ...newMed, reminder_time: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Food Instruction</label>
                <select
                  value={newMed.food_instruction}
                  onChange={(e) => setNewMed({ ...newMed, food_instruction: e.target.value })}
                >
                  <option value="After food">After food</option>
                  <option value="Before food">Before food</option>
                  <option value="With water">With water</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-blue btn-small">Save Medicine Schedule</button>
          </form>
        )}

        {/* Today's Scheduled Medicines Grouped by Time */}
        {medications.length > 0 && (
          <div className="med-schedule-list">
            {medications.map((med) => {
              const taken = med.today_status === 'taken';
              return (
                <div key={med.id} className={`med-row ${taken ? 'is-taken' : ''}`}>
                  <div className="med-time-badge">
                    <strong>{med.reminder_time}</strong>
                    <span>{med.timing_slot}</span>
                  </div>
                  <div className="med-info">
                    <div className="med-name-line">
                      <strong>{med.medicine_name}</strong>
                      <span className="badge">{med.dosage}</span>
                      <span className="med-food">{med.food_instruction}</span>
                      {med.source === 'ai_suggestion' && (
                        <span className="badge badge-yellow">Guide</span>
                      )}
                    </div>
                    <div className="med-issue">For: {med.issue_name}{med.notes ? ` • ${med.notes}` : ''}</div>
                  </div>
                  <div className="med-actions">
                    <button
                      type="button"
                      className={`btn btn-small ${taken ? 'btn-secondary' : 'btn-blue'}`}
                      onClick={() => handleToggleTaken(med)}
                    >
                      {taken ? 'Taken ✓' : 'Mark Taken'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-xs"
                      onClick={() => handleDeleteMed(med.id)}
                      title="Remove"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* AI Medicine Timing Guide */}
        <div className="ai-med-box">
          <div className="ai-med-head">
            <strong>Get Medicine &amp; Timing Guidance</strong>
            <span>Always verify exact medicine &amp; dose with your doctor</span>
          </div>
          <form className="ai-med-form" onSubmit={handleGetAiGuide}>
            <input
              type="text"
              value={aiIssue}
              onChange={(e) => setAiIssue(e.target.value)}
              placeholder="Enter health issue (e.g., Fever & cold, Acidity, Headache)"
              required
            />
            <button type="submit" className="btn btn-blue btn-small" disabled={aiLoading}>
              {aiLoading ? 'Generating...' : 'Suggest Schedule'}
            </button>
          </form>

          {aiGuide && (
            <div className="ai-guide-results">
              {aiGuide.suggestions.map((item, idx) => (
                <div key={idx} className="ai-guide-card">
                  <div>
                    <strong>{item.medicine_name}</strong>
                    <div className="ai-guide-meta">
                      {item.timing_slot} ({item.reminder_time}) • {item.food_instruction} • {item.dosage}
                    </div>
                    {item.notes && <div className="ai-guide-note">{item.notes}</div>}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={() => handleAddSuggested(item)}
                  >
                    + Add Reminder
                  </button>
                </div>
              ))}

              {aiGuide.careTips?.length > 0 && (
                <div className="ai-care-tips">
                  <strong>Daily care tips:</strong> {aiGuide.careTips.join(' • ')}
                </div>
              )}

              <small className="ai-med-disclaimer">{aiGuide.disclaimer}</small>
            </div>
          )}
        </div>

        {/* Recent Check-in History */}
        {checkins.length > 0 && (
          <div className="checkin-history">
            <div className="ch-title">Recent Daily Check-ins</div>
            <div className="ch-chips">
              {checkins.slice(0, 6).map((c) => (
                <span key={c.id} className={`ch-chip ch-${c.status.toLowerCase()}`}>
                  {c.checkin_date}: <strong>{c.status}</strong> ({c.issue_name})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CareTracker;
