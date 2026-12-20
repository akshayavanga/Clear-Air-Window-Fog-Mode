"""EventBridge Scheduler Lambda handler for periodic Fog Mode risk checks.

Triggered automatically by Amazon EventBridge Scheduler (for example, every
15 minutes). Iterates over journeys in DynamoDB, recalculates risk, stores
updated results, and publishes an Amazon SNS email alert whenever a journey
enters HIGH risk.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from demo_data import simulate_fog_delay_drift
from dynamodb_repo import DynamoDBRepository
from risk_engine import calculate_connection_risk
from sns_notifier import SNSNotifier, build_alert_message


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Run one periodic evaluation cycle across all stored train journeys."""
    repo = DynamoDBRepository()
    try:
        notifier: SNSNotifier | None = SNSNotifier()
    except ValueError:
        notifier = None

    simulate_drift = bool((event or {}).get("simulate_demo_drift", True))
    now_minute = datetime.now(timezone.utc).minute

    journeys = repo.list_journeys()
    checked = 0
    high_risk_alerts = 0

    for idx, journey in enumerate(journeys):
        previous_level = (journey.get("risk") or {}).get("risk_level")
        current_delay = int(journey.get("incoming_delay_minutes", 0))

        # No live railway API is connected yet; optional demo drift helps
        # verify EventBridge -> Lambda -> DynamoDB -> SNS end-to-end.
        next_delay = (
            simulate_fog_delay_drift(current_delay, seed_offset=now_minute + idx)
            if simulate_drift and journey.get("data_source", "").startswith("DEMO")
            else current_delay
        )

        risk = calculate_connection_risk(
            scheduled_arrival=journey["scheduled_arrival"],
            connecting_departure=journey["connecting_departure"],
            incoming_delay_minutes=next_delay,
            min_transfer_minutes=int(journey.get("min_transfer_minutes", 15)),
            fog_mode_enabled=bool(journey.get("fog_mode_enabled", True)),
            fog_buffer_minutes=int(journey.get("fog_buffer_minutes", 10)),
        ).to_dict()

        updated_journey = {
            **journey,
            "incoming_delay_minutes": next_delay,
            "risk": risk,
        }
        repo.put_journey(updated_journey)
        checked += 1

        # Alert when HIGH risk is newly reached (avoids spamming identical emails)
        if risk["should_alert"] and previous_level != "HIGH":
            message = build_alert_message(updated_journey, risk)
            sns_message_id = None
            status = "LOGGED_ONLY"
            if notifier is not None:
                sent = notifier.send_high_risk_alert(updated_journey, risk)
                sns_message_id = sent.get("message_id")
                status = "SENT_VIA_SNS"

            repo.record_alert(
                {
                    "alert_id": f"ALT-{uuid.uuid4().hex[:8].upper()}",
                    "journey_id": journey["journey_id"],
                    "risk_level": "HIGH",
                    "subject": message["subject"],
                    "body": message["body"],
                    "recipient_email": journey.get("alert_email", ""),
                    "sns_message_id": sns_message_id,
                    "delivery_status": status,
                }
            )
            high_risk_alerts += 1

    return {
        "checked_journeys": checked,
        "new_high_risk_alerts": high_risk_alerts,
        "simulate_demo_drift": simulate_drift,
        "data_mode": "DEMO_DATA_NO_LIVE_TRAIN_API",
    }
