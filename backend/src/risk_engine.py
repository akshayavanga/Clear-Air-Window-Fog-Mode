"""Pure Python connection risk engine for Fog Mode.

Shared by both the API Lambda and the EventBridge Scheduler Lambda so
risk calculations stay identical everywhere.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from datetime import datetime, timedelta
from typing import Any, Dict

RISK_LOW = "LOW"
RISK_MEDIUM = "MEDIUM"
RISK_HIGH = "HIGH"

DEFAULT_MIN_TRANSFER_MINUTES = 15
DEFAULT_FOG_BUFFER_MINUTES = 10
MEDIUM_SAFETY_WINDOW_MINUTES = 15


@dataclass(frozen=True)
class RiskResult:
    planned_connection_minutes: int
    incoming_delay_minutes: int
    estimated_arrival: str
    remaining_buffer_minutes: int
    min_transfer_minutes: int
    fog_buffer_minutes: int
    required_safe_minutes: int
    risk_level: str
    reason: str
    recommended_action: str
    should_alert: bool

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def parse_timestamp(value: str) -> datetime:
    """Parse an ISO-8601 local timestamp such as '2026-12-20T08:30'."""
    cleaned = value.strip()
    if cleaned.endswith("Z"):
        cleaned = cleaned[:-1]
    return datetime.fromisoformat(cleaned)


def calculate_connection_risk(
    scheduled_arrival: str,
    connecting_departure: str,
    incoming_delay_minutes: int = 0,
    min_transfer_minutes: int = DEFAULT_MIN_TRANSFER_MINUTES,
    fog_mode_enabled: bool = True,
    fog_buffer_minutes: int = DEFAULT_FOG_BUFFER_MINUTES,
) -> RiskResult:
    """Classify missed-connection risk as LOW, MEDIUM, or HIGH.

    Rules:
    - remaining_buffer = (connecting_departure - scheduled_arrival) - delay
    - HIGH: remaining_buffer < min_transfer_minutes (triggers SNS email alert)
    - MEDIUM: remaining_buffer < min_transfer_minutes + active_fog_buffer + 15
    - LOW: otherwise
    """
    arrival_dt = parse_timestamp(scheduled_arrival)
    departure_dt = parse_timestamp(connecting_departure)

    if departure_dt <= arrival_dt:
        raise ValueError("connecting_departure must be after scheduled_arrival")

    delay = max(0, int(incoming_delay_minutes))
    min_transfer = max(1, int(min_transfer_minutes))
    active_fog_buffer = max(0, int(fog_buffer_minutes)) if fog_mode_enabled else 0

    planned_minutes = int(round((departure_dt - arrival_dt).total_seconds() / 60))
    estimated_arrival_dt = arrival_dt + timedelta(minutes=delay)
    remaining_buffer = planned_minutes - delay
    required_safe = min_transfer + active_fog_buffer + MEDIUM_SAFETY_WINDOW_MINUTES

    if remaining_buffer < 0:
        level = RISK_HIGH
        shortfall = abs(remaining_buffer)
        reason = (
            f"Projected arrival is {shortfall} min AFTER the connecting train departs "
            f"(delay {delay} min exceeds {planned_minutes} min connection window)."
        )
        action = "Review alternative connecting trains immediately and prepare to rebook."
        should_alert = True
    elif remaining_buffer < min_transfer:
        level = RISK_HIGH
        reason = (
            f"Only {remaining_buffer} min left to transfer, below the "
            f"{min_transfer} min minimum platform transfer requirement."
        )
        action = "Prepare backup itinerary and request station platform assistance."
        should_alert = True
    elif remaining_buffer < required_safe:
        level = RISK_MEDIUM
        fog_note = (
            f" (includes {active_fog_buffer} min winter fog cushion)"
            if active_fog_buffer > 0
            else ""
        )
        reason = (
            f"{remaining_buffer} min remaining is below the {required_safe} min "
            f"safe comfort window{fog_note}."
        )
        action = "Monitor closely; even a small additional delay could miss the connection."
        should_alert = False
    else:
        level = RISK_LOW
        reason = (
            f"{remaining_buffer} min remaining comfortably exceeds the "
            f"{required_safe} min safe connection target."
        )
        action = "No action needed. Routine scheduled checks continue."
        should_alert = False

    return RiskResult(
        planned_connection_minutes=planned_minutes,
        incoming_delay_minutes=delay,
        estimated_arrival=estimated_arrival_dt.isoformat(timespec="minutes"),
        remaining_buffer_minutes=remaining_buffer,
        min_transfer_minutes=min_transfer,
        fog_buffer_minutes=active_fog_buffer,
        required_safe_minutes=required_safe,
        risk_level=level,
        reason=reason,
        recommended_action=action,
        should_alert=should_alert,
    )
