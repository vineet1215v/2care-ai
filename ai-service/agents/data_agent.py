"""
Data Acquisition & Processing Agent (PDF Layers A & B)
Cleans, normalizes, and time-aligns symptoms, vitals, and EHR records
from the shared SQLite health_wallet.db (read-only).
"""

import sqlite3
from typing import Dict, List, Any
from config import HEALTH_WALLET_DB


SYMPTOM_SYNONYMS = {
    "fever": "Persistent Fever",
    "persistent fever": "Persistent Fever",
    "shortness of breath": "Shortness of Breath",
    "breathlessness": "Shortness of Breath",
    "chest tightness": "Chest Tightness",
    "chest pain": "Chest Tightness",
    "fatigue": "Fatigue / Weakness",
    "fatigue / weakness": "Fatigue / Weakness",
    "elevated heart rate": "Elevated Heart Rate",
    "high heart rate": "Elevated Heart Rate",
    "cough": "Cough",
    "dizziness": "Dizziness",
    "low blood pressure": "Low Blood Pressure",
}


def normalize_input(symptoms: List[str], age: int, duration_days: int) -> Dict[str, Any]:
    """Clean and normalize symptom strings and numeric bounds."""
    cleaned = []
    seen = set()
    for raw in symptoms:
        key = str(raw).strip().lower()
        canonical = SYMPTOM_SYNONYMS.get(key, raw.strip())
        if canonical and canonical not in seen:
            seen.add(canonical)
            cleaned.append(canonical)

    return {
        "symptoms": cleaned,
        "symptom_set": seen,
        "age": max(1, min(120, int(age))),
        "duration_days": max(1, min(60, int(duration_days))),
    }


def fetch_patient_ehr_snapshots() -> List[Dict[str, Any]]:
    """
    Read registered patients and their latest recorded vitals/reports
    from backend/database/health_wallet.db in read-only mode.
    """
    if not HEALTH_WALLET_DB.exists():
        return []

    conn = None
    try:
        conn = sqlite3.connect(f"file:{HEALTH_WALLET_DB}?mode=ro", uri=True)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        cur.execute(
            """
            SELECT id, full_name, email
            FROM users
            WHERE role = 'patient'
            ORDER BY id DESC
            """
        )
        patients = [dict(row) for row in cur.fetchall()]

        snapshots = []
        for p in patients:
            cur.execute(
                """
                SELECT v.vital_type, v.value, v.unit, v.recorded_at, r.report_type, r.title
                FROM vitals v
                JOIN reports r ON r.id = v.report_id
                WHERE r.user_id = ?
                ORDER BY v.recorded_at DESC, v.id DESC
                LIMIT 10
                """,
                (p["id"],),
            )
            vitals = [dict(row) for row in cur.fetchall()]

            cur.execute(
                """
                SELECT COUNT(*) AS count
                FROM reports
                WHERE user_id = ?
                """,
                (p["id"],),
            )
            reports_count = cur.fetchone()["count"]

            snapshots.append(
                {
                    "id": p["id"],
                    "full_name": p["full_name"],
                    "email": p["email"],
                    "reports_count": reports_count,
                    "vitals": vitals,
                }
            )
        return snapshots
    except sqlite3.Error:
        return []
    finally:
        if conn:
            conn.close()
