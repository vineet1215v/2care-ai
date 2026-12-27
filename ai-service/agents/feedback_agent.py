"""
Feedback & Learning Agent (PDF Sections 3 & 4)
Records clinician Approve / Hold decisions in a local SQLite audit database
so outcomes persist across restarts and can inform future model refinement.
"""

import sqlite3
from datetime import datetime, timezone
from typing import Dict
from config import FEEDBACK_DB


def _ensure_db() -> None:
    FEEDBACK_DB.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(FEEDBACK_DB) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS clinical_feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_id TEXT NOT NULL,
                item_type TEXT NOT NULL,
                decision TEXT NOT NULL,
                patient TEXT,
                notes TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS intake_cases (
                id TEXT PRIMARY KEY,
                patient_id INTEGER,
                patient_name TEXT NOT NULL,
                symptoms_json TEXT NOT NULL,
                age INTEGER,
                duration_days INTEGER,
                concern TEXT NOT NULL,
                severity TEXT NOT NULL,
                confidence INTEGER NOT NULL,
                time_window TEXT NOT NULL,
                score INTEGER NOT NULL,
                signal TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_intake_case(case: Dict) -> Dict:
    """Persist a patient chatbot intake case so doctors see it immediately in Triage Queue."""
    import json

    _ensure_db()
    ts = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(FEEDBACK_DB) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO intake_cases (
                id, patient_id, patient_name, symptoms_json, age, duration_days,
                concern, severity, confidence, time_window, score, signal, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                case["id"],
                case.get("patient_id"),
                case["patient"],
                json.dumps(case.get("symptoms", [])),
                case.get("age"),
                case.get("duration_days"),
                case["concern"],
                case["severity"],
                int(case["confidence"]),
                case["timeWindow"],
                int(case["score"]),
                case["signal"],
                ts,
            ),
        )
        conn.commit()
    return case


def get_intake_cases() -> list[Dict]:
    """Retrieve patient-submitted chatbot intake cases sorted newest first."""
    _ensure_db()
    with sqlite3.connect(FEEDBACK_DB) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT id, patient_name AS patient, concern, severity, confidence,
                   time_window AS timeWindow, score, signal
            FROM intake_cases
            ORDER BY created_at DESC
            LIMIT 20
            """
        ).fetchall()
    return [{**dict(r), "source": "ehr"} for r in rows]


def record_decision(
    item_id: str,
    item_type: str,
    decision: str,
    patient: str | None = None,
    notes: str | None = None,
) -> int:
    _ensure_db()
    ts = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(FEEDBACK_DB) as conn:
        conn.execute(
            """
            INSERT INTO clinical_feedback (item_id, item_type, decision, patient, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (item_id, item_type, decision, patient, notes, ts),
        )
        conn.commit()
        count = conn.execute("SELECT COUNT(*) FROM clinical_feedback").fetchone()[0]
    return int(count)


def get_latest_decisions(item_type: str) -> Dict[str, str]:
    _ensure_db()
    with sqlite3.connect(FEEDBACK_DB) as conn:
        rows = conn.execute(
            """
            SELECT item_id, decision
            FROM clinical_feedback
            WHERE item_type = ?
            ORDER BY id ASC
            """,
            (item_type,),
        ).fetchall()
    return {row[0]: row[1] for row in rows}
