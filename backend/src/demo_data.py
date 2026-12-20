"""Clearly labeled demo train journey dataset for Fog Mode.

NOTE: A verified live train-status API is NOT connected yet.
All schedules and delays below are illustrative demo records used for
MVP testing and hackathon evaluation.
"""

from __future__ import annotations

from typing import Any, Dict, List


DEMO_JOURNEYS: List[Dict[str, Any]] = [
    {
        "journey_id": "DEMO-101",
        "passenger_name": "Demo Passenger A",
        "alert_email": "demo-alerts@example.com",
        "origin_station": "New Delhi (NDLS)",
        "hub_station": "Kanpur Central (CNB)",
        "destination_station": "Varanasi Jn (BSB)",
        "inbound_train_number": "12420",
        "inbound_train_name": "Gomti Express (Demo)",
        "connecting_train_number": "22436",
        "connecting_train_name": "Vande Bharat Link (Demo)",
        "scheduled_arrival": "2026-12-21T07:15",
        "connecting_departure": "2026-12-21T08:10",
        "incoming_delay_minutes": 48,
        "min_transfer_minutes": 15,
        "fog_mode_enabled": True,
        "fog_buffer_minutes": 10,
        "data_source": "DEMO_DATA",
    },
    {
        "journey_id": "DEMO-102",
        "passenger_name": "Demo Passenger B",
        "alert_email": "demo-alerts@example.com",
        "origin_station": "Amritsar Jn (ASR)",
        "hub_station": "Ambala Cantt (UMB)",
        "destination_station": "Chandigarh (CDG)",
        "inbound_train_number": "12014",
        "inbound_train_name": "Shatabdi Express (Demo)",
        "connecting_train_number": "12925",
        "connecting_train_name": "Paschim Connector (Demo)",
        "scheduled_arrival": "2026-12-21T09:05",
        "connecting_departure": "2026-12-21T10:15",
        "incoming_delay_minutes": 38,
        "min_transfer_minutes": 15,
        "fog_mode_enabled": True,
        "fog_buffer_minutes": 10,
        "data_source": "DEMO_DATA",
    },
    {
        "journey_id": "DEMO-103",
        "passenger_name": "Demo Passenger C",
        "alert_email": "demo-alerts@example.com",
        "origin_station": "Agra Cantt (AGC)",
        "hub_station": "Jhansi Jn (VGLJ)",
        "destination_station": "Bhopal Jn (BPL)",
        "inbound_train_number": "12002",
        "inbound_train_name": "Winter Corridor Exp (Demo)",
        "connecting_train_number": "12628",
        "connecting_train_name": "Karnataka Express (Demo)",
        "scheduled_arrival": "2026-12-21T10:40",
        "connecting_departure": "2026-12-21T12:15",
        "incoming_delay_minutes": 20,
        "min_transfer_minutes": 15,
        "fog_mode_enabled": True,
        "fog_buffer_minutes": 10,
        "data_source": "DEMO_DATA",
    },
    {
        "journey_id": "DEMO-104",
        "passenger_name": "Demo Passenger D",
        "alert_email": "demo-alerts@example.com",
        "origin_station": "Lucknow NR (LKO)",
        "hub_station": "Moradabad (MB)",
        "destination_station": "Dehradun (DDN)",
        "inbound_train_number": "12327",
        "inbound_train_name": "Upasana Express (Demo)",
        "connecting_train_number": "14113",
        "connecting_train_name": "Link Express (Demo)",
        "scheduled_arrival": "2026-12-21T06:20",
        "connecting_departure": "2026-12-21T07:05",
        "incoming_delay_minutes": 55,
        "min_transfer_minutes": 15,
        "fog_mode_enabled": True,
        "fog_buffer_minutes": 10,
        "data_source": "DEMO_DATA",
    },
]


def simulate_fog_delay_drift(current_delay: int, seed_offset: int = 0) -> int:
    """Return a deterministic sample delay tweak for EventBridge demo runs.

    Used ONLY when no live railway status API is connected.
    """
    step = ((current_delay + seed_offset) % 13) - 4  # range -4 to +8 min
    return max(0, current_delay + step)
