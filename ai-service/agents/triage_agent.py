"""
Severity Prioritization Agent (PDF Layer C • Innovation 2)
Ranks patients dynamically by estimated time to irreversible harm,
combining real EHR vitals from SQLite with baseline demonstration cases.
"""

from typing import List, Dict, Any
from agents.feedback_agent import get_latest_decisions, get_intake_cases


BASELINE_CASES = [
    {
        "id": "PG-1042",
        "patient": "R. Sharma (64M)",
        "concern": "Suspected Sepsis Progression",
        "severity": "Critical",
        "confidence": 84,
        "timeWindow": "Within 25 min",
        "score": 92,
        "signal": "Rising heart rate & lactate trend",
        "source": "baseline",
    },
    {
        "id": "PG-1038",
        "patient": "A. Patel (52F)",
        "concern": "Acute Cardiac Ischemia Risk",
        "severity": "High",
        "confidence": 78,
        "timeWindow": "Within 45 min",
        "score": 81,
        "signal": "Chest tightness + BP volatility",
        "source": "baseline",
    },
    {
        "id": "PG-1051",
        "patient": "M. Nair (71M)",
        "concern": "Respiratory Deterioration",
        "severity": "High",
        "confidence": 73,
        "timeWindow": "Within 90 min",
        "score": 74,
        "signal": "Expected recovery lagging baseline",
        "source": "baseline",
    },
    {
        "id": "PG-1029",
        "patient": "S. Verma (38F)",
        "concern": "Dengue Fluid Monitoring",
        "severity": "Moderate",
        "confidence": 69,
        "timeWindow": "Within 4 hrs",
        "score": 52,
        "signal": "Mild platelet decline, stable vitals",
        "source": "baseline",
    },
]


def _score_ehr_patient(snapshot: Dict[str, Any]) -> Dict[str, Any] | None:
    vitals = snapshot.get("vitals", [])
    if not vitals:
        return None

    score = 35
    signals = []
    concern = "Routine Vital Follow-up"

    for v in vitals:
        vtype = str(v.get("vital_type", "")).lower()
        try:
            val = float(v.get("value", 0))
        except (TypeError, ValueError):
            continue

        if "sugar" in vtype and val >= 180:
            score += 28
            signals.append(f"Elevated {v['vital_type']} ({val:g} {v['unit']})")
            concern = "Hyperglycemia Monitoring"
        elif "heart rate" in vtype and val >= 100:
            score += 26
            signals.append(f"High {v['vital_type']} ({val:g} {v['unit']})")
            concern = "Tachycardia Risk"
        elif "systolic" in vtype and val >= 145:
            score += 24
            signals.append(f"Elevated BP ({val:g} {v['unit']})")
            concern = "Blood Pressure Instability"
        elif "temperature" in vtype and val >= 38.0:
            score += 20
            signals.append(f"Fever reading ({val:g} {v['unit']})")
            concern = "Febrile Progression Check"

    score = min(95, score)
    if score >= 85:
        severity, window = "Critical", "Within 30 min"
    elif score >= 65:
        severity, window = "High", "Within 60 min"
    elif score >= 45:
        severity, window = "Moderate", "Within 3 hrs"
    else:
        severity, window = "Low", "Routine check"

    return {
        "id": f"EHR-{snapshot['id']}",
        "patient": snapshot["full_name"],
        "concern": concern,
        "severity": severity,
        "confidence": min(90, 50 + len(signals) * 14),
        "timeWindow": window,
        "score": score,
        "signal": signals[0] if signals else f"Latest vital: {vitals[0]['vital_type']} ({vitals[0]['value']} {vitals[0]['unit']})",
        "source": "ehr",
    }


def build_triage_queue(ehr_snapshots: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Build severity-ranked patient queue merging chatbot intakes, EHR vitals & baseline cases."""
    decisions = get_latest_decisions("triage")
    queue: List[Dict[str, Any]] = []

    # Include patient-submitted chatbot intake cases first
    queue.extend(get_intake_cases())

    for snap in ehr_snapshots:
        scored = _score_ehr_patient(snap)
        if scored:
            queue.append(scored)

    queue.extend([dict(case) for case in BASELINE_CASES])

    for item in queue:
        item["status"] = decisions.get(
            item["id"],
            "Approved" if item["id"] == "PG-1029" else "Pending Review",
        )

    queue.sort(key=lambda item: item["score"], reverse=True)
    return queue
