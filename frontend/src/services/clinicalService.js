/**
 * 2Care Clinical Intelligence Service
 * Connects to the Python FastAPI multi-agent service (default http://localhost:8000)
 * with automatic local fallback so the dashboard always stays interactive.
 */

const AI_BASE_URL = process.env.REACT_APP_AI_URL || 'http://localhost:8000';

export const INITIAL_TRIAGE_QUEUE = [
  {
    id: 'PG-1042',
    patient: 'R. Sharma (64M)',
    concern: 'Suspected Sepsis Progression',
    severity: 'Critical',
    confidence: 84,
    timeWindow: 'Within 25 min',
    score: 92,
    signal: 'Rising heart rate & lactate trend',
    status: 'Pending Review'
  },
  {
    id: 'PG-1038',
    patient: 'A. Patel (52F)',
    concern: 'Acute Cardiac Ischemia Risk',
    severity: 'High',
    confidence: 78,
    timeWindow: 'Within 45 min',
    score: 81,
    signal: 'Chest tightness + BP volatility',
    status: 'Pending Review'
  },
  {
    id: 'PG-1051',
    patient: 'M. Nair (71M)',
    concern: 'Respiratory Deterioration',
    severity: 'High',
    confidence: 73,
    timeWindow: 'Within 90 min',
    score: 74,
    signal: 'Expected recovery lagging baseline',
    status: 'Pending Review'
  },
  {
    id: 'PG-1029',
    patient: 'S. Verma (38F)',
    concern: 'Dengue Fluid Monitoring',
    severity: 'Moderate',
    confidence: 69,
    timeWindow: 'Within 4 hrs',
    score: 52,
    signal: 'Mild platelet decline, stable vitals',
    status: 'Approved'
  }
];

export const INITIAL_RECOMMENDATIONS = [
  {
    id: 'REC-1',
    patient: 'R. Sharma (64M)',
    action: 'Order blood culture panel & initiate broad-spectrum IV protocol',
    window: 'Safe window: 25 min',
    delayRisk: 'Elevated risk of organ hypoperfusion if delayed beyond 60 min',
    safetyCheck: 'No penicillin allergy • Renal dose adjusted',
    guideline: 'Early Sepsis Bundle',
    decision: 'pending'
  },
  {
    id: 'REC-2',
    patient: 'A. Patel (52F)',
    action: 'Perform 12-lead ECG and serial troponin screening',
    window: 'Safe window: 45 min',
    delayRisk: 'Delayed intervention may miss early cardiac intervention window',
    safetyCheck: 'Allergy profile cleared • History of hypertension noted',
    guideline: 'Chest Pain Pathway',
    decision: 'pending'
  },
  {
    id: 'REC-3',
    patient: 'M. Nair (71M)',
    action: 'Step up oxygen monitoring and repeat chest imaging',
    window: 'Safe window: 90 min',
    delayRisk: 'Potential silent decline in oxygenation despite stable readings',
    safetyCheck: 'Comorbidity check passed (COPD history)',
    guideline: 'Respiratory Recovery Check',
    decision: 'approved'
  }
];

export const SILENT_FAILURE_WATCH = [
  {
    id: 'SF-1',
    patient: 'M. Nair (71M)',
    metric: 'Recovery Index',
    expected: 'Improving',
    actual: 'Plateaued',
    state: 'Watch',
    note: 'Vitals appear calm, but response is trailing expected curve.'
  },
  {
    id: 'SF-2',
    patient: 'R. Sharma (64M)',
    metric: 'Heart Rate Trend',
    expected: '78 bpm',
    actual: '108 bpm',
    state: 'Alert',
    note: 'Divergence detected over the past 3 hours.'
  },
  {
    id: 'SF-3',
    patient: 'S. Verma (38F)',
    metric: 'Hydration Response',
    expected: 'Stable',
    actual: 'On Track',
    state: 'Stable',
    note: 'Tracking closely with expected recovery trajectory.'
  }
];

export const SYMPTOM_OPTIONS = [
  'Persistent Fever',
  'Shortness of Breath',
  'Chest Tightness',
  'Fatigue / Weakness',
  'Elevated Heart Rate',
  'Cough',
  'Dizziness',
  'Low Blood Pressure'
];

export async function fetchTriageQueue() {
  try {
    const res = await fetch(`${AI_BASE_URL}/triage/queue`);
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return INITIAL_TRIAGE_QUEUE;
}

export async function fetchRecommendations() {
  try {
    const res = await fetch(`${AI_BASE_URL}/recommendations`);
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return INITIAL_RECOMMENDATIONS;
}

export async function fetchSilentFailureWatch() {
  try {
    const res = await fetch(`${AI_BASE_URL}/monitoring/silent-failure`);
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return SILENT_FAILURE_WATCH;
}

export async function recordClinicianDecision({ itemId, itemType, decision, patient }) {
  try {
    await fetch(`${AI_BASE_URL}/feedback/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, itemType, decision, patient })
    });
  } catch {
    // Keep optimistic UI state when offline
  }
}

export async function runHospitalTwinSimulation({ inflowBoost, icuBeds, staffOnDuty }) {
  try {
    const res = await fetch(`${AI_BASE_URL}/simulate/hospital-twin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inflowBoost, icuBeds, staffOnDuty })
    });
    if (res.ok) return await res.json();
  } catch {
    // Fall back to local math
  }

  const currentIcu = 28;
  const currentVent = 16;
  const currentWard = 94;
  const projectedIcu = Math.round(currentIcu * (1 + inflowBoost / 100));
  const projectedVent = Math.round(currentVent * (1 + inflowBoost / 115));
  const projectedWard = Math.round(currentWard * (1 + inflowBoost / 130));
  const icuOccPct = Math.min(140, Math.round((projectedIcu / Math.max(icuBeds, 1)) * 100));
  const staffRatio = Number((projectedIcu / Math.max(staffOnDuty, 1)).toFixed(1));
  const status = icuOccPct >= 95 ? 'Shortage Risk' : icuOccPct >= 80 ? 'High Load' : 'Balanced';
  const recommendation =
    icuOccPct >= 95
      ? `Open ${Math.max(4, projectedIcu - icuBeds + 4)} overflow ICU beds and alert standby nursing teams.`
      : icuOccPct >= 80
      ? 'Prepare step-down beds and monitor ventilator allocation closely.'
      : 'Current bed and staffing capacity comfortably covers projected inflow.';

  return {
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
  };
}

export async function sendChatMessage({ role, message, state, userId, userName, forceAnalyze = false }) {
  try {
    const res = await fetch(`${AI_BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, message, state, userId, userName, forceAnalyze })
    });
    if (res.ok) return await res.json();
  } catch {
    // Offline fallback response
  }
  return {
    reply: 'The assistant is currently unreachable. Please make sure the AI service is running on port 8000 and try again.',
    quickReplies: [],
    toolsUsed: [],
    state: state || {},
    analysis: null,
    dashboardUpdated: false
  };
}

export async function analyzeUploadedReport({ reportId, title, reportType, filePath, fileName, vitals }) {
  try {
    const res = await fetch(`${AI_BASE_URL}/analyze/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportId, title, reportType, filePath, fileName, vitals })
    });
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return {
    summary: `${reportType || 'Report'} ready for clinician review`,
    priority: 'Routine',
    flags: vitals?.length ? vitals.map((v) => `${v.vital_type}: ${v.value} ${v.unit}`) : ['No vital readings attached yet'],
    recommendation: 'Review this file with your doctor. Adding vitals helps track changes over time.',
    suggestedMarkers: [],
    note: 'Assisted screening only — visual highlights and notes must always be verified by a qualified doctor.'
  };
}

export async function fetchMedicineSuggestions({ issue, age = 35, vitals = [] }) {
  try {
    const res = await fetch(`${AI_BASE_URL}/care/medicine-suggestions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ issue, age, vitals })
    });
    if (res.ok) return await res.json();
  } catch {
    // Graceful fallback
  }
  return {
    issue,
    suggestions: [
      {
        medicine_name: 'Doctor-prescribed medication',
        dosage: 'As directed by doctor',
        timing_slot: 'Morning',
        reminder_time: '08:00',
        food_instruction: 'After food',
        notes: 'Confirm exact medication and dose with your physician.'
      }
    ],
    careTips: ['Log your daily symptoms every evening.', 'Stay hydrated and rest adequately.'],
    disclaimer: 'Educational guide only — always confirm exact medicine, dose, and safety with your doctor or pharmacist.'
  };
}

export async function runTrajectoryForecast({ symptoms, age, durationDays }) {
  try {
    const res = await fetch(`${AI_BASE_URL}/predict/trajectory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptoms, age, durationDays })
    });
    if (res.ok) return await res.json();
  } catch {
    // Fall back cleanly to local scoring
  }

  const s = new Set(symptoms);
  const ageFactor = age >= 60 ? 14 : age >= 45 ? 7 : 0;
  const durFactor = Math.min(durationDays * 2, 12);

  const conditions = [
    {
      name: 'Acute Respiratory Infection',
      confidence: Math.min(
        94,
        24 + (s.has('Cough') ? 24 : 0) + (s.has('Shortness of Breath') ? 22 : 0) + (s.has('Persistent Fever') ? 14 : 0) + ageFactor / 2
      ),
      driver: s.has('Shortness of Breath') ? 'Breathing effort & duration' : 'Fever and symptom overlap'
    },
    {
      name: 'Early Systemic Infection',
      confidence: Math.min(
        92,
        18 + (s.has('Persistent Fever') ? 22 : 0) + (s.has('Elevated Heart Rate') ? 22 : 0) + (s.has('Low Blood Pressure') ? 18 : 0) + durFactor
      ),
      driver: 'Combined fever, pulse trend & fatigue'
    },
    {
      name: 'Cardiac Strain / Ischemia',
      confidence: Math.min(
        90,
        12 + (s.has('Chest Tightness') ? 36 : 0) + (s.has('Dizziness') ? 16 : 0) + (s.has('Shortness of Breath') ? 14 : 0) + ageFactor
      ),
      driver: s.has('Chest Tightness') ? 'Chest tightness + age profile' : 'Baseline cardiovascular screen'
    }
  ]
    .map((c) => ({ ...c, confidence: Math.round(c.confidence) }))
    .sort((a, b) => b.confidence - a.confidence);

  const peak = conditions[0].confidence;
  const trajectory = [
    Math.max(12, Math.round(peak * 0.42)),
    Math.max(18, Math.round(peak * 0.56)),
    Math.max(24, Math.round(peak * 0.72)),
    Math.max(30, Math.round(peak * 0.85)),
    Math.min(96, Math.round(peak * 0.94))
  ];

  const riskLevel = peak >= 75 ? 'High' : peak >= 55 ? 'Moderate' : 'Low';
  const windowText = peak >= 75 ? 'Review within 30 min' : peak >= 55 ? 'Review within 2 hrs' : 'Routine monitoring';

  return {
    conditions,
    labels: ['Now', '+2h', '+6h', '+12h', '+24h'],
    trajectory,
    riskLevel,
    windowText
  };
}
