"""
Deterministic Pipeline Orchestrator (PDF Section 4)
Coordinates all 2Care agents in strict, transparent sequence
and records a human-readable execution trace.
"""

from typing import List, Dict, Any
from agents.data_agent import normalize_input, fetch_patient_ehr_snapshots
from agents.trajectory_agent import forecast_trajectory
from agents.triage_agent import build_triage_queue
from agents.treatment_agent import build_recommendations
from agents.monitoring_agent import detect_silent_failures
from agents.digital_twin_agent import simulate_hospital_resources


def run_trajectory_pipeline(
    symptoms: List[str], age: int, duration_days: int
) -> Dict[str, Any]:
    features = normalize_input(symptoms, age, duration_days)
    forecast = forecast_trajectory(features)
    forecast["pipelineTrace"] = [
        f"data_agent: normalized {len(features['symptoms'])} symptoms (age={features['age']}, duration={features['duration_days']}d)",
        f"trajectory_agent: top condition '{forecast['conditions'][0]['name']}' ({forecast['conditions'][0]['confidence']}%)",
        f"safety_gate: flagged '{forecast['riskLevel']}' priority — {forecast['windowText']} (clinician approval required)",
    ]
    return forecast


def get_triage_pipeline() -> List[Dict[str, Any]]:
    snapshots = fetch_patient_ehr_snapshots()
    return build_triage_queue(snapshots)


def get_recommendations_pipeline() -> List[Dict[str, Any]]:
    queue = get_triage_pipeline()
    return build_recommendations(queue)


def get_monitoring_pipeline() -> List[Dict[str, Any]]:
    snapshots = fetch_patient_ehr_snapshots()
    return detect_silent_failures(snapshots)


def run_hospital_twin_pipeline(
    inflow_boost: int,
    icu_beds: int,
    staff_on_duty: int,
    current_icu: int = 28,
    current_vent: int = 16,
    current_ward: int = 94,
) -> Dict[str, Any]:
    return simulate_hospital_resources(
        inflow_boost=inflow_boost,
        icu_beds=icu_beds,
        staff_on_duty=staff_on_duty,
        current_icu=current_icu,
        current_vent=current_vent,
        current_ward=current_ward,
    )
