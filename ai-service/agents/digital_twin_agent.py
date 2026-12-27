"""
Hospital Digital Twin Agent (PDF Layer D • Innovation 5)
Simulates patient inflow, ICU demand, ventilator load, and staffing ratios
to minimize future harm and prevent overload before it occurs.
"""

from typing import Dict, Any


def simulate_hospital_resources(
    inflow_boost: int,
    icu_beds: int,
    staff_on_duty: int,
    current_icu: int = 28,
    current_vent: int = 16,
    current_ward: int = 94,
) -> Dict[str, Any]:
    projected_icu = round(current_icu * (1 + inflow_boost / 100))
    projected_vent = round(current_vent * (1 + inflow_boost / 115))
    projected_ward = round(current_ward * (1 + inflow_boost / 130))

    icu_occ_pct = min(140, round((projected_icu / max(icu_beds, 1)) * 100))
    staff_ratio = round(projected_icu / max(staff_on_duty, 1), 1)

    if icu_occ_pct >= 95:
        status = "Shortage Risk"
        overflow_needed = max(4, projected_icu - icu_beds + 4)
        recommendation = (
            f"Open {overflow_needed} overflow ICU beds and alert standby nursing teams."
        )
    elif icu_occ_pct >= 80:
        status = "High Load"
        recommendation = (
            "Prepare step-down beds and monitor ventilator allocation closely."
        )
    else:
        status = "Balanced"
        recommendation = (
            "Current bed and staffing capacity comfortably covers projected inflow."
        )

    return {
        "currentIcu": current_icu,
        "currentVent": current_vent,
        "currentWard": current_ward,
        "projectedIcu": projected_icu,
        "projectedVent": projected_vent,
        "projectedWard": projected_ward,
        "icuOccPct": icu_occ_pct,
        "staffRatio": staff_ratio,
        "status": status,
        "recommendation": recommendation,
    }
