"""
2Care Python AI Service — FastAPI Entry Point
Run: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

from typing import List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pathlib import Path
from config import FRONTEND_URL, UPLOADS_DIR, GEMINI_MODEL
from agents.llm_agent import generate_json, is_llm_configured
from schemas import (
    TrajectoryRequest,
    TrajectoryResponse,
    TriageItem,
    RecommendationItem,
    SilentFailureItem,
    HospitalTwinRequest,
    HospitalTwinResponse,
    FeedbackRequest,
    FeedbackResponse,
    McpCallRequest,
    ChatRequest,
    ChatResponse,
)
from orchestrator import (
    run_trajectory_pipeline,
    get_triage_pipeline,
    get_recommendations_pipeline,
    get_monitoring_pipeline,
    run_hospital_twin_pipeline,
)
from agents.feedback_agent import record_decision
from agents.chat_agent import process_chat_message
from mcp_tools import list_mcp_tools, call_mcp_tool

app = FastAPI(
    title="2Care AI Decision Support Service",
    version="1.0.0",
    description="Deterministic multi-agent pipeline for trajectory forecasting, severity triage, safety-checked recommendations, silent failure monitoring, and hospital digital twin simulation.",
)

allowed_origins = [
    o.strip().rstrip("/")
    for o in f"{FRONTEND_URL},http://localhost:3000,http://127.0.0.1:3000".split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "2Care AI Decision Support",
        "llmConfigured": is_llm_configured(),
        "model": GEMINI_MODEL if is_llm_configured() else None,
    }


@app.post("/predict/trajectory", response_model=TrajectoryResponse)
def predict_trajectory(payload: TrajectoryRequest):
    return run_trajectory_pipeline(
        symptoms=payload.symptoms,
        age=payload.age,
        duration_days=payload.durationDays,
    )


@app.get("/triage/queue", response_model=List[TriageItem])
def triage_queue():
    return get_triage_pipeline()


@app.get("/recommendations", response_model=List[RecommendationItem])
def recommendations():
    return get_recommendations_pipeline()


@app.get("/monitoring/silent-failure", response_model=List[SilentFailureItem])
def silent_failure_monitoring():
    return get_monitoring_pipeline()


@app.post("/simulate/hospital-twin", response_model=HospitalTwinResponse)
def simulate_hospital_twin(payload: HospitalTwinRequest):
    return run_hospital_twin_pipeline(
        inflow_boost=payload.inflowBoost,
        icu_beds=payload.icuBeds,
        staff_on_duty=payload.staffOnDuty,
        current_icu=payload.currentIcu,
        current_vent=payload.currentVent,
        current_ward=payload.currentWard,
    )


@app.post("/feedback/decision", response_model=FeedbackResponse)
def submit_feedback(payload: FeedbackRequest):
    total = record_decision(
        item_id=payload.itemId,
        item_type=payload.itemType,
        decision=payload.decision,
        patient=payload.patient,
        notes=payload.notes,
    )
    return FeedbackResponse(
        saved=True,
        itemId=payload.itemId,
        decision=payload.decision,
        totalRecorded=total,
    )


@app.get("/mcp/tools")
def mcp_list_tools():
    return {"tools": list_mcp_tools()}


@app.post("/mcp/call")
def mcp_invoke_tool(payload: McpCallRequest):
    try:
        result = call_mcp_tool(payload.name, payload.arguments)
        return {"tool": payload.name, "result": result}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/analyze/report")
def analyze_report(payload: dict):
    """
    Multimodal Gemini review of an uploaded report (actual image/PDF bytes when
    present in backend/uploads + metadata + vitals) returning structured findings,
    priority, and optional percentage bounding boxes (`suggestedMarkers`) for
    the interactive ImageAnnotator. Always requires qualified clinician review.
    """
    title = str(payload.get("title") or "").strip()
    report_type = str(payload.get("reportType") or "Other").strip()
    file_path_rel = str(payload.get("filePath") or "").strip()
    file_name = str(payload.get("fileName") or "").strip()
    vitals = payload.get("vitals") or []

    # Resolve real uploaded file safely inside UPLOADS_DIR
    resolved_image: Path | None = None
    if file_path_rel:
        candidate = (UPLOADS_DIR / file_path_rel.replace("\\", "/")).resolve()
        try:
            if candidate.is_file() and candidate.is_relative_to(UPLOADS_DIR.resolve()):
                resolved_image = candidate
        except ValueError:
            resolved_image = None

    if is_llm_configured():
        vitals_text = (
            "; ".join(f"{v.get('vital_type')}: {v.get('value')} {v.get('unit')}" for v in vitals)
            if vitals
            else "None attached"
        )
        system_msg = (
            "You are a transparent clinical decision-support assistant reviewing a medical report "
            "for a patient and their doctor. Be careful, objective, and never claim a definitive diagnosis."
        )
        prompt = (
            f"Report title: {title}\n"
            f"Report type: {report_type}\n"
            f"Filename: {file_name}\n"
            f"Attached vitals: {vitals_text}\n\n"
            "Inspect the attached report image/document (if provided) together with the metadata and vitals.\n"
            "Return ONLY valid JSON with exact keys:\n"
            "{\n"
            '  "summary": str (concise 1-line finding),\n'
            '  "priority": "High" | "Moderate" | "Routine",\n'
            '  "flags": [str] (2-4 concise observations or risk flags),\n'
            '  "recommendation": str (clear next step for clinician follow-up),\n'
            '  "suggestedMarkers": [\n'
            '    {"label": str, "severity": "Critical"|"High"|"Moderate"|"Note", "note": str, "x_pct": float(0-90), "y_pct": float(0-90), "w_pct": float(5-45), "h_pct": float(5-45)}\n'
            "  ] (0 to 3 visually noticeable regions of interest ONLY if an image is attached and notable regions are visible; otherwise empty array)\n"
            "}"
        )
        llm_out = generate_json(
            prompt,
            system_instruction=system_msg,
            image_path=resolved_image,
            temperature=0.2,
            timeout=30,
        )
        if llm_out and llm_out.get("summary"):
            raw_markers = llm_out.get("suggestedMarkers") or []
            clean_markers = []
            for m in raw_markers[:3]:
                try:
                    sev = m.get("severity", "High")
                    if sev not in {"Critical", "High", "Moderate", "Note"}:
                        sev = "High"
                    clean_markers.append(
                        {
                            "label": str(m.get("label", "Area to review"))[:70],
                            "severity": sev,
                            "note": str(m.get("note", ""))[:220],
                            "x_pct": max(0.0, min(90.0, float(m.get("x_pct", 30)))),
                            "y_pct": max(0.0, min(90.0, float(m.get("y_pct", 30)))),
                            "w_pct": max(0.0, min(50.0, float(m.get("w_pct", 20)))),
                            "h_pct": max(0.0, min(50.0, float(m.get("h_pct", 20)))),
                        }
                    )
                except (TypeError, ValueError):
                    continue

            priority = str(llm_out.get("priority", "Routine"))
            if priority not in {"High", "Moderate", "Routine"}:
                priority = "Routine"

            return {
                "summary": str(llm_out["summary"]),
                "priority": priority,
                "flags": [str(f) for f in (llm_out.get("flags") or [])][:5],
                "recommendation": str(llm_out.get("recommendation", "Review with a qualified physician.")),
                "suggestedMarkers": clean_markers,
                "poweredBy": GEMINI_MODEL,
                "note": "Assisted screening only — visual highlights and notes must always be verified by a qualified doctor.",
            }

    # Deterministic fallback if Gemini is unreachable
    combined = f"{title} {file_name}".lower()
    flags = []
    priority = "Routine"

    for v in vitals:
        vtype = str(v.get("vital_type") or "")
        unit = str(v.get("unit") or "")
        try:
            val = float(v.get("value"))
        except (TypeError, ValueError):
            continue
        vt_low = vtype.lower()
        if "sugar" in vt_low and val >= 180:
            flags.append(f"High {vtype}: {val:g} {unit}")
            priority = "High"
        elif "systolic" in vt_low and val >= 145:
            flags.append(f"Elevated {vtype}: {val:g} {unit}")
            priority = "High"
        elif "heart rate" in vt_low and val >= 100:
            flags.append(f"Elevated {vtype}: {val:g} {unit}")
            priority = "Moderate" if priority == "Routine" else priority
        else:
            flags.append(f"{vtype}: {val:g} {unit} recorded")

    if any(k in combined for k in ("cancer", "tumor", "oncology", "malignan", "biopsy")):
        flags.insert(0, "High-priority oncology keyword detected in report label")
        priority = "High"
        summary = f"Priority {report_type} — prompt specialist review recommended"
        recommendation = "Share this report with a specialist promptly for verified interpretation."
    else:
        summary = f"{report_type} stored and ready for clinician review"
        recommendation = "Review this file with your doctor for verified interpretation."

    return {
        "summary": summary,
        "priority": priority,
        "flags": flags,
        "recommendation": recommendation,
        "suggestedMarkers": [],
        "note": "Assisted screening only — final interpretation always requires a qualified doctor.",
    }


@app.post("/care/medicine-suggestions")
def medicine_suggestions(payload: dict):
    """
    Educational medication & daily timing guidance powered by Gemini.
    Always explicitly instructs patients to verify exact drug & dosage with a doctor/pharmacist.
    """
    issue = str(payload.get("issue") or "General health discomfort").strip()
    age = int(payload.get("age") or 35)
    vitals = payload.get("vitals") or []

    vitals_text = (
        "; ".join(f"{v.get('vital_type')}: {v.get('value')} {v.get('unit')}" for v in vitals[:6])
        if vitals
        else "None recorded"
    )

    if is_llm_configured():
        system_msg = (
            "You are a careful healthcare education assistant. Suggest commonly discussed supportive/OTC "
            "or typical care-class options and general meal/time scheduling (Morning/Afternoon/Night) for the stated issue. "
            "ALWAYS avoid claiming a prescription order, keep dosages conservative/general (e.g. 'As directed by doctor/label'), "
            "and remind the patient to confirm with a qualified doctor or pharmacist."
        )
        prompt = (
            f"Health issue: {issue}\n"
            f"Age: {age}\n"
            f"Latest vitals: {vitals_text}\n\n"
            "Return ONLY valid JSON with exact keys:\n"
            "{\n"
            '  "issue": str,\n'
            '  "suggestions": [\n'
            '    {\n'
            '      "medicine_name": str (safe OTC name or general medication class),\n'
            '      "dosage": str (e.g. "As directed on label / by doctor"),\n'
            '      "timing_slot": "Morning" | "Afternoon" | "Evening" | "Night",\n'
            '      "reminder_time": str (24h HH:MM like "08:00", "14:00", "21:00"),\n'
            '      "food_instruction": "After food" | "Before food" | "With water",\n'
            '      "notes": str (short safety tip / why it is commonly used)\n'
            "    }\n"
            "  ] (2 to 4 items),\n"
            '  "careTips": [str] (2-3 daily supportive tips),\n'
            '  "disclaimer": str\n'
            "}"
        )
        llm_out = generate_json(prompt, system_instruction=system_msg, temperature=0.2, timeout=25)
        if llm_out and isinstance(llm_out.get("suggestions"), list) and len(llm_out["suggestions"]) > 0:
            cleaned = []
            for item in llm_out["suggestions"][:4]:
                slot = item.get("timing_slot", "Morning")
                if slot not in {"Morning", "Afternoon", "Evening", "Night"}:
                    slot = "Morning"
                food = item.get("food_instruction", "After food")
                if food not in {"After food", "Before food", "With water"}:
                    food = "After food"
                cleaned.append(
                    {
                        "medicine_name": str(item.get("medicine_name", "Supportive care"))[:100],
                        "dosage": str(item.get("dosage", "As directed by doctor"))[:60],
                        "timing_slot": slot,
                        "reminder_time": str(item.get("reminder_time", "08:00"))[:5],
                        "food_instruction": food,
                        "notes": str(item.get("notes", ""))[:220],
                    }
                )
            return {
                "issue": issue,
                "suggestions": cleaned,
                "careTips": [str(t) for t in (llm_out.get("careTips") or [])][:4],
                "disclaimer": str(
                    llm_out.get(
                        "disclaimer",
                        "Educational guide only — always confirm exact medicine, dose, and safety with your doctor or pharmacist.",
                    )
                ),
            }

    return {
        "issue": issue,
        "suggestions": [
            {
                "medicine_name": "Doctor-prescribed primary medication",
                "dosage": "As directed by doctor",
                "timing_slot": "Morning",
                "reminder_time": "08:00",
                "food_instruction": "After food",
                "notes": "Add your exact prescription name and timing once confirmed by your doctor.",
            },
            {
                "medicine_name": "Oral hydration / electrolyte support",
                "dosage": "1 glass as needed",
                "timing_slot": "Afternoon",
                "reminder_time": "14:00",
                "food_instruction": "With water",
                "notes": "General supportive comfort while monitoring your daily progress.",
            },
        ],
        "careTips": [
            "Log how you feel every day using the Daily Check-in.",
            "Keep taking prescribed medicines at the same time each day.",
            "Contact a doctor promptly if symptoms worsen."
        ],
        "disclaimer": "Educational guide only — always confirm exact medicine, dose, and safety with your doctor or pharmacist.",
    }


@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(payload: ChatRequest):
    return process_chat_message(
        role=payload.role,
        message=payload.message,
        state=payload.state,
        user_id=payload.userId,
        user_name=payload.userName,
        force_analyze=payload.forceAnalyze,
    )
