"""
MCP (Model Context Protocol) Tool Registry for 2Care
Exposes each Python agent as a discoverable, JSON-Schema-described tool
that can be invoked by the chatbot agent over HTTP (`/mcp/tools`, `/mcp/call`)
or wrapped in an external MCP client/server.
"""

from typing import Dict, Any, Callable, List
from agents.data_agent import normalize_input, fetch_patient_ehr_snapshots
from agents.trajectory_agent import forecast_trajectory
from agents.triage_agent import build_triage_queue
from agents.treatment_agent import build_recommendations
from agents.monitoring_agent import detect_silent_failures
from agents.digital_twin_agent import simulate_hospital_resources
from agents.feedback_agent import save_intake_case


def _tool_get_patient_context(args: Dict[str, Any]) -> Dict[str, Any]:
    patient_id = args.get("patient_id")
    snapshots = fetch_patient_ehr_snapshots()
    if patient_id is not None:
        match = next((s for s in snapshots if s["id"] == int(patient_id)), None)
        return match or {"id": patient_id, "vitals": [], "reports_count": 0}
    return {"patients_count": len(snapshots), "patients": snapshots}


def _tool_run_trajectory_forecast(args: Dict[str, Any]) -> Dict[str, Any]:
    features = normalize_input(
        symptoms=args.get("symptoms", []),
        age=int(args.get("age", 40)),
        duration_days=int(args.get("duration_days", 2)),
    )
    return forecast_trajectory(features)


def _tool_get_triage_queue(args: Dict[str, Any]) -> Dict[str, Any]:
    snapshots = fetch_patient_ehr_snapshots()
    queue = build_triage_queue(snapshots)
    return {"count": len(queue), "queue": queue}


def _tool_submit_intake_to_triage(args: Dict[str, Any]) -> Dict[str, Any]:
    forecast = args["forecast"]
    top = forecast["conditions"][0]
    confidence = int(top["confidence"])
    risk = forecast["riskLevel"]
    severity = "Critical" if confidence >= 82 else ("High" if risk == "High" else ("Moderate" if risk == "Moderate" else "Low"))
    score = min(98, max(35, confidence + (10 if severity == "Critical" else 0)))
    case_id = f"CHAT-{args.get('patient_id') or 'GUEST'}-{args.get('tag', '01')}"

    case = {
        "id": case_id,
        "patient_id": args.get("patient_id"),
        "patient": args.get("patient_name") or "Patient",
        "symptoms": args.get("symptoms", []),
        "age": args.get("age"),
        "duration_days": args.get("duration_days"),
        "concern": top["name"],
        "severity": severity,
        "confidence": confidence,
        "timeWindow": forecast["windowText"].replace("Review w", "W"),
        "score": score,
        "signal": f"Chat intake: {', '.join(args.get('symptoms', [])[:3])}",
    }
    save_intake_case(case)
    return {"queued": True, "case": case}


def _tool_get_care_recommendations(args: Dict[str, Any]) -> Dict[str, Any]:
    snapshots = fetch_patient_ehr_snapshots()
    queue = build_triage_queue(snapshots)
    recs = build_recommendations(queue)
    return {"count": len(recs), "recommendations": recs}


def _tool_check_silent_failures(args: Dict[str, Any]) -> Dict[str, Any]:
    snapshots = fetch_patient_ehr_snapshots()
    items = detect_silent_failures(snapshots)
    return {"count": len(items), "items": items}


def _tool_simulate_hospital_twin(args: Dict[str, Any]) -> Dict[str, Any]:
    return simulate_hospital_resources(
        inflow_boost=int(args.get("inflow_boost", 20)),
        icu_beds=int(args.get("icu_beds", 40)),
        staff_on_duty=int(args.get("staff_on_duty", 28)),
    )


MCP_TOOLS: Dict[str, Dict[str, Any]] = {
    "get_patient_context": {
        "description": "Fetch a patient's latest EHR vitals and report counts from SQLite (or summary across patients for doctors).",
        "inputSchema": {
            "type": "object",
            "properties": {"patient_id": {"type": "integer"}},
        },
        "handler": _tool_get_patient_context,
    },
    "run_trajectory_forecast": {
        "description": "Predict likely conditions, confidence scores, and 24-hour risk progression from normalized symptoms.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "symptoms": {"type": "array", "items": {"type": "string"}},
                "age": {"type": "integer"},
                "duration_days": {"type": "integer"},
            },
            "required": ["symptoms"],
        },
        "handler": _tool_run_trajectory_forecast,
    },
    "submit_intake_to_triage": {
        "description": "Queue an analyzed patient intake case into the doctor's severity triage queue.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "patient_id": {"type": "integer"},
                "patient_name": {"type": "string"},
                "symptoms": {"type": "array", "items": {"type": "string"}},
                "age": {"type": "integer"},
                "duration_days": {"type": "integer"},
                "forecast": {"type": "object"},
                "tag": {"type": "string"},
            },
            "required": ["forecast"],
        },
        "handler": _tool_submit_intake_to_triage,
    },
    "get_triage_queue": {
        "description": "Retrieve the dynamically ranked patient severity queue.",
        "inputSchema": {"type": "object", "properties": {}},
        "handler": _tool_get_triage_queue,
    },
    "get_care_recommendations": {
        "description": "Generate safety-checked, time-bound treatment recommendations.",
        "inputSchema": {"type": "object", "properties": {}},
        "handler": _tool_get_care_recommendations,
    },
    "check_silent_failures": {
        "description": "Detect patients whose recovery curve is diverging from expected progress.",
        "inputSchema": {"type": "object", "properties": {}},
        "handler": _tool_check_silent_failures,
    },
    "simulate_hospital_twin": {
        "description": "Simulate ICU bed, ventilator, ward, and staffing load for a projected inflow surge.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "inflow_boost": {"type": "integer"},
                "icu_beds": {"type": "integer"},
                "staff_on_duty": {"type": "integer"},
            },
        },
        "handler": _tool_simulate_hospital_twin,
    },
}


def list_mcp_tools() -> List[Dict[str, Any]]:
    """Return MCP-formatted tool definitions without Python handler refs."""
    return [
        {
            "name": name,
            "description": meta["description"],
            "inputSchema": meta["inputSchema"],
        }
        for name, meta in MCP_TOOLS.items()
    ]


def call_mcp_tool(name: str, arguments: Dict[str, Any] | None = None) -> Dict[str, Any]:
    """Execute a registered MCP tool by name with validated arguments."""
    if name not in MCP_TOOLS:
        raise ValueError(f"Unknown MCP tool: {name}")
    handler: Callable[[Dict[str, Any]], Dict[str, Any]] = MCP_TOOLS[name]["handler"]
    return handler(arguments or {})
