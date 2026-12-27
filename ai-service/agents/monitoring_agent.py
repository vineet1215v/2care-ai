"""
Silent Failure Monitoring Agent (PDF Innovation 4)
Compares expected treatment recovery curves against actual patient progress
to surface hidden deterioration early.
"""

from typing import List, Dict, Any


BASELINE_WATCH = [
    {
        "id": "SF-1",
        "patient": "M. Nair (71M)",
        "metric": "Recovery Index",
        "expected": "Improving",
        "actual": "Plateaued",
        "state": "Watch",
        "note": "Vitals appear calm, but response is trailing expected curve.",
    },
    {
        "id": "SF-2",
        "patient": "R. Sharma (64M)",
        "metric": "Heart Rate Trend",
        "expected": "78 bpm",
        "actual": "108 bpm",
        "state": "Alert",
        "note": "Divergence detected over the past 3 hours.",
    },
    {
        "id": "SF-3",
        "patient": "S. Verma (38F)",
        "metric": "Hydration Response",
        "expected": "Stable",
        "actual": "On Track",
        "state": "Stable",
        "note": "Tracking closely with expected recovery trajectory.",
    },
]


def detect_silent_failures(ehr_snapshots: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Evaluate real EHR vital trends alongside baseline watch cases."""
    items: List[Dict[str, Any]] = []

    for snap in ehr_snapshots:
        vitals = snap.get("vitals", [])
        if len(vitals) < 2:
            continue
        latest, previous = vitals[0], vitals[1]
        if latest["vital_type"] != previous["vital_type"]:
            continue
        try:
            v_now = float(latest["value"])
            v_prev = float(previous["value"])
        except (TypeError, ValueError):
            continue

        pct_change = ((v_now - v_prev) / v_prev * 100) if v_prev else 0
        if pct_change >= 15:
            state = "Alert"
            note = f"{latest['vital_type']} rose {pct_change:.0f}% vs previous reading."
        elif pct_change >= 5:
            state = "Watch"
            note = f"Mild upward drift in {latest['vital_type']} (+{pct_change:.0f}%)."
        else:
            state = "Stable"
            note = "Tracking within expected baseline range."

        items.append(
            {
                "id": f"SF-EHR-{snap['id']}",
                "patient": snap["full_name"],
                "metric": latest["vital_type"],
                "expected": f"{v_prev:g} {latest['unit']}",
                "actual": f"{v_now:g} {latest['unit']}",
                "state": state,
                "note": note,
            }
        )

    items.extend(BASELINE_WATCH)
    return items[:6]
