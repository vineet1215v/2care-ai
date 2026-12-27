"""
Multi-Turn Conversational Agent powered by Gemini LLM + 2Care MCP Tools.
- Patient Mode: reads real patient EHR context, asks smart clarifying follow-up
  questions with quick-reply chips, runs trajectory + safety-checked care plan,
  and queues the case directly into the doctor's Triage Queue.
- Doctor Mode: interprets natural clinical/operational queries, calls the matching
  MCP tools on real live data, and synthesizes concise clinician-ready answers.
"""

import json
import re
import time
from typing import Dict, Any, List, Optional
from mcp_tools import call_mcp_tool
from agents.llm_agent import generate_json, is_llm_configured


SYMPTOM_KEYWORDS = {
    "Persistent Fever": ["fever", "temperature", "hot", "chills"],
    "Shortness of Breath": ["breath", "breathing", "shortness", "breathless", "panting"],
    "Chest Tightness": ["chest", "tightness", "pressure", "heart pain"],
    "Fatigue / Weakness": ["fatigue", "tired", "weak", "weakness", "exhausted"],
    "Elevated Heart Rate": ["heart rate", "racing", "palpitation", "fast pulse", "pulse"],
    "Cough": ["cough", "coughing", "cold"],
    "Dizziness": ["dizzy", "dizziness", "lightheaded", "faint"],
    "Low Blood Pressure": ["low bp", "low blood pressure", "hypotension"],
}


def _extract_symptoms(text: str) -> List[str]:
    lower = text.lower()
    found = []
    for canonical, keywords in SYMPTOM_KEYWORDS.items():
        if any(kw in lower for kw in keywords):
            found.append(canonical)
    return found


def _extract_duration(text: str) -> Optional[int]:
    lower = text.lower()
    m = re.search(r"(\d+)\s*(day|days|d)\b", lower)
    if m:
        return max(1, min(60, int(m.group(1))))
    if "week" in lower:
        return 7
    if "today" in lower or "just started" in lower:
        return 1
    if "4+" in lower or "more than 3" in lower:
        return 5
    if "2–3" in lower or "2-3" in lower:
        return 3
    return None


def _extract_age(text: str) -> Optional[int]:
    lower = text.lower()
    m = re.search(r"(?:age\s*[:=]?\s*|i\s*am\s*|i'm\s*|\b)(\d{1,3})\s*(?:years?|yrs?|yo|y/o)?\b", lower)
    if m:
        num = int(m.group(1))
        if 1 <= num <= 115 and "day" not in lower[m.end():m.end() + 6] and "%" not in lower[m.end():m.end() + 3]:
            return num
    return None


def _extract_twin_params(text: str) -> Dict[str, int]:
    inflow = re.search(r"(\d+)\s*%", text)
    beds = re.search(r"(\d+)\s*(?:icu\s*)?beds?", text, re.IGNORECASE)
    staff = re.search(r"(\d+)\s*staff", text, re.IGNORECASE)
    return {
        "inflow_boost": int(inflow.group(1)) if inflow else 35,
        "icu_beds": int(beds.group(1)) if beds else 40,
        "staff_on_duty": int(staff.group(1)) if staff else 28,
    }


def _handle_patient_turn(
    message: str,
    state: Dict[str, Any],
    user_id: Optional[int],
    user_name: Optional[str],
    force_analyze: bool,
) -> Dict[str, Any]:
    tools_used: List[str] = []
    lower = message.lower().strip()

    symptoms = list(state.get("symptoms", []))
    duration = state.get("durationDays")
    age = state.get("age")
    history = list(state.get("history", []))
    history.append(f"Patient: {message}")

    # Load real patient EHR context once via MCP
    patient_ctx = state.get("patientCtx")
    if not state.get("contextLoaded"):
        patient_ctx = call_mcp_tool("get_patient_context", {"patient_id": user_id})
        tools_used.append("get_patient_context")

    # Extract details heuristically AND let Gemini refine dynamically
    if "none of these" not in lower:
        for s in _extract_symptoms(message):
            if s not in symptoms:
                symptoms.append(s)

    if duration is None:
        d = _extract_duration(message)
        if d is not None:
            duration = d

    if age is None and not (duration and str(duration) == lower):
        if "age" in state.get("lastAsked", "") or "yo" in lower or "year" in lower or "age" in lower or "i am" in lower:
            a = _extract_age(message)
            if a is not None:
                age = a

    new_state: Dict[str, Any] = {
        "symptoms": symptoms,
        "durationDays": duration,
        "age": age,
        "askedRelated": state.get("askedRelated", False),
        "contextLoaded": True,
        "patientCtx": patient_ctx,
        "history": history[-8:],
        "lastAsked": "",
    }

    # Try Gemini-driven natural clarifying question when still gathering info
    if not force_analyze and "analyze now" not in lower and is_llm_configured():
        ehr_summary = ""
        if patient_ctx and patient_ctx.get("vitals"):
            v_str = ", ".join(f"{v['vital_type']}: {v['value']} {v['unit']}" for v in patient_ctx["vitals"][:4])
            ehr_summary = f"Patient's latest recorded vitals: {v_str}."

        intake_prompt = (
            f"Conversation so far:\n" + "\n".join(new_state["history"]) + "\n\n"
            f"Extracted so far: symptoms={symptoms}, durationDays={duration}, age={age}.\n"
            f"{ehr_summary}\n"
            "Decide whether you have enough information to analyze (at least 1 symptom + either duration or age, "
            "or >= 2 turns answered). Return JSON:\n"
            "{\n"
            '  "readyToAnalyze": bool,\n'
            '  "extractedSymptoms": [str],\n'
            '  "durationDays": int or null,\n'
            '  "age": int or null,\n'
            '  "question": str (warm, concise single follow-up question if not ready),\n'
            '  "quickReplies": [str] (3-4 short clickable answer options, always include "Analyze Now")\n'
            "}"
        )
        llm_intake = generate_json(
            intake_prompt,
            system_instruction="You are Care Assistant, a calm, empathetic medical intake helper. Ask ONE clear question at a time. Never diagnose definitively.",
            temperature=0.25,
        )
        if llm_intake:
            for s in llm_intake.get("extractedSymptoms") or []:
                s_clean = str(s).strip()
                if s_clean and s_clean not in symptoms and len(symptoms) < 8:
                    symptoms.append(s_clean)
            if duration is None and isinstance(llm_intake.get("durationDays"), int):
                duration = llm_intake["durationDays"]
            if age is None and isinstance(llm_intake.get("age"), int):
                age = llm_intake["age"]

            new_state["symptoms"] = symptoms
            new_state["durationDays"] = duration
            new_state["age"] = age

            if not llm_intake.get("readyToAnalyze") and llm_intake.get("question"):
                replies = [str(x)[:32] for x in (llm_intake.get("quickReplies") or [])][:4]
                if "Analyze Now" not in replies:
                    replies.append("Analyze Now")
                new_state["history"].append(f"Assistant: {llm_intake['question']}")
                return {
                    "reply": str(llm_intake["question"]),
                    "quickReplies": replies,
                    "toolsUsed": tools_used,
                    "state": new_state,
                    "analysis": None,
                    "dashboardUpdated": False,
                }
            elif llm_intake.get("readyToAnalyze"):
                force_analyze = True

    # Deterministic fallback intake flow if LLM did not respond
    if not symptoms and not force_analyze:
        new_state["lastAsked"] = "symptoms"
        return {
            "reply": "Tell me what symptoms you are feeling today, and I will ask a few quick questions to analyze your situation for your care team.",
            "quickReplies": ["Persistent Fever", "Shortness of Breath", "Chest Tightness", "Cough & Fatigue"],
            "toolsUsed": tools_used,
            "state": new_state,
            "analysis": None,
            "dashboardUpdated": False,
        }

    if not force_analyze and "analyze now" not in lower:
        if duration is None:
            new_state["lastAsked"] = "duration"
            return {
                "reply": f"Got it — I noted **{', '.join(symptoms)}**. How many days have you been experiencing this?",
                "quickReplies": ["1 day", "2–3 days", "4+ days", "Analyze Now"],
                "toolsUsed": tools_used,
                "state": new_state,
                "analysis": None,
                "dashboardUpdated": False,
            }
        if age is None:
            new_state["lastAsked"] = "age"
            return {
                "reply": "Almost done — what is your age? (This helps tailor your risk check accurately.)",
                "quickReplies": ["25 years", "45 years", "62 years", "Analyze Now"],
                "toolsUsed": tools_used,
                "state": new_state,
                "analysis": None,
                "dashboardUpdated": False,
            }

    # Execute full 2Care MCP Agent Chain on real collected data
    final_symptoms = symptoms or ["General discomfort"]
    final_age = int(age or 38)
    final_duration = int(duration or 2)

    forecast = call_mcp_tool(
        "run_trajectory_forecast",
        {"symptoms": final_symptoms, "age": final_age, "duration_days": final_duration},
    )
    tools_used.append("run_trajectory_forecast")

    tag = str(int(time.time()))[-4:]
    queued = call_mcp_tool(
        "submit_intake_to_triage",
        {
            "patient_id": user_id,
            "patient_name": user_name or "Patient",
            "symptoms": final_symptoms,
            "age": final_age,
            "duration_days": final_duration,
            "forecast": forecast,
            "tag": tag,
        },
    )
    tools_used.append("submit_intake_to_triage")

    recs = call_mcp_tool("get_care_recommendations", {})
    tools_used.append("get_care_recommendations")

    top = forecast["conditions"][0]
    from agents.treatment_agent import _load_json
    guidelines = _load_json("guidelines.json")
    matched_rule = guidelines.get(top["name"], {})
    matched_rec = next(
        (r for r in recs["recommendations"] if r["patient"] == (user_name or "Patient")),
        None,
    )
    recommended_action = (
        matched_rec["action"]
        if matched_rec
        else matched_rule.get("action", "Please follow up with your doctor for clinical evaluation.")
    )

    reply = (
        f"I analyzed your symptoms and shared a structured summary with your doctor's queue.\n\n"
        f"**Possible focus:** {top['name']} ({top['confidence']}%)\n"
        f"**Priority:** {forecast['riskLevel']} — {forecast['windowText']}"
    )

    return {
        "reply": reply,
        "quickReplies": ["Start new check"],
        "toolsUsed": tools_used,
        "state": {"contextLoaded": True, "completed": True},
        "analysis": {
            "topCondition": top["name"],
            "confidence": top["confidence"],
            "riskLevel": forecast["riskLevel"],
            "windowText": forecast["windowText"],
            "action": recommended_action,
            "queuedId": queued["case"]["id"],
            "dashboardNotified": True,
        },
        "dashboardUpdated": True,
    }


def _handle_doctor_turn(message: str) -> Dict[str, Any]:
    lower = message.lower()
    tools_used: List[str] = []
    tool_outputs: Dict[str, Any] = {}
    dashboard_updated = False

    if any(k in lower for k in ("triage", "urgent", "queue", "priority", "critical", "patients")):
        tool_outputs["triage_queue"] = call_mcp_tool("get_triage_queue", {})
        tools_used.append("get_triage_queue")
        dashboard_updated = True

    if any(k in lower for k in ("silent", "drift", "watch", "monitor", "recovery")):
        tool_outputs["silent_failures"] = call_mcp_tool("check_silent_failures", {})
        tools_used.append("check_silent_failures")
        dashboard_updated = True

    if any(k in lower for k in ("simulate", "icu", "bed", "twin", "staff", "inflow")):
        params = _extract_twin_params(message)
        tool_outputs["hospital_twin"] = {
            "params": params,
            "result": call_mcp_tool("simulate_hospital_twin", params),
        }
        tools_used.append("simulate_hospital_twin")

    if any(k in lower for k in ("care", "recommend", "treatment", "window", "guideline")):
        tool_outputs["care_recommendations"] = call_mcp_tool("get_care_recommendations", {})
        tools_used.append("get_care_recommendations")
        dashboard_updated = True

    # If doctor described patient symptoms, run forecast
    symptoms = _extract_symptoms(message)
    if symptoms and "triage_queue" not in tool_outputs:
        age = _extract_age(message) or 50
        duration = _extract_duration(message) or 2
        tool_outputs["trajectory_forecast"] = call_mcp_tool(
            "run_trajectory_forecast",
            {"symptoms": symptoms, "age": age, "duration_days": duration},
        )
        tools_used.append("run_trajectory_forecast")

    # If no specific keyword matched, gather real live overview via MCP
    if not tool_outputs:
        tool_outputs["patient_context"] = call_mcp_tool("get_patient_context", {})
        tool_outputs["triage_queue"] = call_mcp_tool("get_triage_queue", {})
        tools_used.extend(["get_patient_context", "get_triage_queue"])

    # Use Gemini to synthesize crisp clinical answer from real MCP tool data
    if is_llm_configured():
        prompt = (
            f"Doctor asked: {message}\n\n"
            f"Live MCP tool results:\n{json.dumps(tool_outputs, indent=2)[:5500]}\n\n"
            "Write a concise, well-structured clinical/operational answer using ONLY the live data above. "
            "Use short bold bullet points if helpful. Return JSON:\n"
            '{"reply": str, "quickReplies": [str] (up to 3 short follow-ups)}'
        )
        llm_res = generate_json(
            prompt,
            system_instruction="You are 2Care Clinical Assistant, a concise clinical decision-support assistant for doctors. Never fabricate patient records not present in the tool results.",
            temperature=0.2,
        )
        if llm_res and llm_res.get("reply"):
            return {
                "reply": str(llm_res["reply"]),
                "quickReplies": [str(q)[:32] for q in (llm_res.get("quickReplies") or ["Show triage queue", "Check silent failures", "Simulate 40% inflow"])][:3],
                "toolsUsed": tools_used,
                "state": {},
                "analysis": None,
                "dashboardUpdated": dashboard_updated,
            }

    # Deterministic fallback formatting
    if "triage_queue" in tool_outputs:
        q = tool_outputs["triage_queue"]["queue"]
        lines = [f"• **{i['patient']}** — {i['concern']} (*{i['severity']}*, {i['timeWindow']})" for i in q[:4]]
        return {
            "reply": f"Current ranked triage queue (**{len(q)} cases**):\n" + "\n".join(lines),
            "quickReplies": ["Check silent failures", "Care recommendations", "Simulate 40% inflow"],
            "toolsUsed": tools_used,
            "state": {},
            "analysis": None,
            "dashboardUpdated": True,
        }

    if "hospital_twin" in tool_outputs:
        p = tool_outputs["hospital_twin"]["params"]
        sim = tool_outputs["hospital_twin"]["result"]
        return {
            "reply": (
                f"**Hospital Twin (+{p['inflow_boost']}% inflow, {p['icu_beds']} ICU beds):**\n"
                f"Projected ICU load: **{sim['icuOccPct']}%** ({sim['projectedIcu']}/{p['icu_beds']}) — **{sim['status']}**\n"
                f"Staff ratio: **{sim['staffRatio']} : 1**\n"
                f"Action: {sim['recommendation']}"
            ),
            "quickReplies": ["Show triage queue", "Check silent failures", "Care recommendations"],
            "toolsUsed": tools_used,
            "state": {},
            "analysis": None,
            "dashboardUpdated": False,
        }

    return {
        "reply": "Ask me to review the triage queue, check silent failure alerts, summarize care windows, simulate ICU surge capacity, or analyze symptoms.",
        "quickReplies": ["Show triage queue", "Check silent failures", "Care recommendations", "Simulate 40% inflow"],
        "toolsUsed": tools_used,
        "state": {},
        "analysis": None,
        "dashboardUpdated": False,
    }


def process_chat_message(
    role: str,
    message: str,
    state: Optional[Dict[str, Any]] = None,
    user_id: Optional[int] = None,
    user_name: Optional[str] = None,
    force_analyze: bool = False,
) -> Dict[str, Any]:
    current_state = dict(state or {})
    if message.strip().lower() == "start new check":
        return {
            "reply": "Sure — describe the new symptoms you're experiencing today.",
            "quickReplies": ["Persistent Fever", "Shortness of Breath", "Chest Tightness", "Cough & Fatigue"],
            "toolsUsed": [],
            "state": {"contextLoaded": True},
            "analysis": None,
            "dashboardUpdated": False,
        }

    if role == "doctor":
        return _handle_doctor_turn(message)

    return _handle_patient_turn(
        message=message,
        state=current_state,
        user_id=user_id,
        user_name=user_name,
        force_analyze=force_analyze,
    )
