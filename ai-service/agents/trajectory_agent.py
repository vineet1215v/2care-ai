"""
Trajectory Forecasting Agent (PDF Layer C • Innovation 1)
Uses Gemini LLM to analyze real symptom inputs, age, and duration and produce
ranked likely conditions + 24-hour trajectory curve.
Falls back seamlessly to deterministic explainable scoring if offline.
"""

from typing import Dict, Any, List
from agents.llm_agent import generate_json


def _deterministic_forecast(features: Dict[str, Any]) -> Dict[str, Any]:
    s = features["symptom_set"]
    age = features["age"]
    duration = features["duration_days"]

    age_factor = 14 if age >= 60 else (7 if age >= 45 else 0)
    dur_factor = min(duration * 2, 12)

    conditions = [
        {
            "name": "Acute Respiratory Infection",
            "confidence": min(
                94,
                24
                + (24 if "Cough" in s else 0)
                + (22 if "Shortness of Breath" in s else 0)
                + (14 if "Persistent Fever" in s else 0)
                + round(age_factor / 2),
            ),
            "driver": (
                "Breathing effort & duration"
                if "Shortness of Breath" in s
                else "Fever and symptom overlap"
            ),
        },
        {
            "name": "Early Systemic Infection",
            "confidence": min(
                92,
                18
                + (22 if "Persistent Fever" in s else 0)
                + (22 if "Elevated Heart Rate" in s else 0)
                + (18 if "Low Blood Pressure" in s else 0)
                + dur_factor,
            ),
            "driver": "Combined fever, pulse trend & fatigue",
        },
        {
            "name": "Cardiac Strain / Ischemia",
            "confidence": min(
                90,
                12
                + (36 if "Chest Tightness" in s else 0)
                + (16 if "Dizziness" in s else 0)
                + (14 if "Shortness of Breath" in s else 0)
                + age_factor,
            ),
            "driver": (
                "Chest tightness + age profile"
                if "Chest Tightness" in s
                else "Baseline cardiovascular screen"
            ),
        },
    ]

    conditions.sort(key=lambda c: c["confidence"], reverse=True)
    peak = conditions[0]["confidence"]

    trajectory = [
        max(12, round(peak * 0.42)),
        max(18, round(peak * 0.56)),
        max(24, round(peak * 0.72)),
        max(30, round(peak * 0.85)),
        min(96, round(peak * 0.94)),
    ]

    if peak >= 75:
        risk_level, window_text = "High", "Review within 30 min"
    elif peak >= 55:
        risk_level, window_text = "Moderate", "Review within 2 hrs"
    else:
        risk_level, window_text = "Low", "Routine monitoring"

    return {
        "conditions": conditions,
        "labels": ["Now", "+2h", "+6h", "+12h", "+24h"],
        "trajectory": trajectory,
        "riskLevel": risk_level,
        "windowText": window_text,
    }


def forecast_trajectory(features: Dict[str, Any]) -> Dict[str, Any]:
    """Compute ranked conditions and 24-hour trajectory risk curve using Gemini when available."""
    symptoms_list: List[str] = features.get("symptoms", [])
    age = features.get("age", 40)
    duration = features.get("duration_days", 2)

    system_msg = (
        "You are 2Care Clinical Assistant, a transparent clinical decision-support assistant. "
        "Analyze patient symptoms, age, and duration and return ONLY valid JSON. "
        "Never claim certainty or replace a doctor."
    )
    prompt = (
        f"Patient symptoms: {', '.join(symptoms_list) or 'None specified'}\n"
        f"Age: {age}\n"
        f"Duration: {duration} day(s)\n\n"
        "Return JSON with exact keys:\n"
        '{\n'
        '  "conditions": [{"name": str, "confidence": int(1-95), "driver": str}] (exactly 3 items, highest first),\n'
        '  "trajectory": [int, int, int, int, int] (5 rising or evolving 0-100 risk % values for Now, +2h, +6h, +12h, +24h),\n'
        '  "riskLevel": "High" | "Moderate" | "Low",\n'
        '  "windowText": str (e.g. "Review within 30 min", "Review within 2 hrs", "Routine monitoring")\n'
        '}'
    )

    llm_data = generate_json(prompt, system_instruction=system_msg, temperature=0.2)
    if llm_data and isinstance(llm_data.get("conditions"), list) and len(llm_data["conditions"]) >= 1:
        cleaned_conditions = []
        for c in llm_data["conditions"][:3]:
            try:
                conf = max(5, min(95, int(c.get("confidence", 50))))
                cleaned_conditions.append(
                    {
                        "name": str(c.get("name", "Clinical Review Needed"))[:60],
                        "confidence": conf,
                        "driver": str(c.get("driver", "Symptom combination"))[:120],
                    }
                )
            except (TypeError, ValueError):
                continue

        traj_raw = llm_data.get("trajectory")
        trajectory = (
            [max(0, min(100, int(x))) for x in traj_raw[:5]]
            if isinstance(traj_raw, list) and len(traj_raw) == 5
            else None
        )
        risk = str(llm_data.get("riskLevel", "Moderate"))
        if risk not in {"High", "Moderate", "Low"}:
            risk = "Moderate"

        if cleaned_conditions and trajectory:
            cleaned_conditions.sort(key=lambda x: x["confidence"], reverse=True)
            return {
                "conditions": cleaned_conditions,
                "labels": ["Now", "+2h", "+6h", "+12h", "+24h"],
                "trajectory": trajectory,
                "riskLevel": risk,
                "windowText": str(llm_data.get("windowText", "Review within 2 hrs"))[:50],
            }

    return _deterministic_forecast(features)
