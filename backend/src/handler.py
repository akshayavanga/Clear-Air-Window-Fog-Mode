"""AWS Lambda API handler for Fog Mode (API Gateway HTTP API v2 / Function URL).

Routes:
  GET    /health           -> service health check (reports DEMO_DATA mode)
  GET    /journeys         -> list journeys stored in DynamoDB
  POST   /journeys         -> create a journey, compute risk, store, alert if HIGH
  PUT    /journeys/{id}    -> update delay / details, recompute risk, alert if HIGH
  DELETE /journeys/{id}    -> remove a journey
  GET    /alerts           -> list recorded SNS alerts
  POST   /seed-demo        -> seed clearly labeled demo journeys into DynamoDB
"""

from __future__ import annotations

import json
import uuid
from typing import Any, Dict, Tuple

from demo_data import DEMO_JOURNEYS
from dynamodb_repo import DynamoDBRepository
from risk_engine import calculate_connection_risk
from sns_notifier import SNSNotifier, build_alert_message


CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
}


def _response(status_code: int, body: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(body),
    }


def _parse_route(event: Dict[str, Any]) -> Tuple[str, str]:
    http_ctx = event.get("requestContext", {}).get("http", {})
    method = http_ctx.get("method") or event.get("httpMethod") or "GET"
    path = http_ctx.get("path") or event.get("rawPath") or event.get("path") or "/"
    return method.upper(), path.rstrip("/") or "/"


def _evaluate_and_save(
    repo: DynamoDBRepository,
    notifier: SNSNotifier | None,
    payload: Dict[str, Any],
    existing_id: str | None = None,
) -> Tuple[Dict[str, Any], Dict[str, Any] | None]:
    journey_id = existing_id or payload.get("journey_id") or f"JRN-{uuid.uuid4().hex[:6].upper()}"

    risk = calculate_connection_risk(
        scheduled_arrival=payload["scheduled_arrival"],
        connecting_departure=payload["connecting_departure"],
        incoming_delay_minutes=int(payload.get("incoming_delay_minutes", 0)),
        min_transfer_minutes=int(payload.get("min_transfer_minutes", 15)),
        fog_mode_enabled=bool(payload.get("fog_mode_enabled", True)),
        fog_buffer_minutes=int(payload.get("fog_buffer_minutes", 10)),
    ).to_dict()

    record = {
        "journey_id": journey_id,
        "passenger_name": payload.get("passenger_name", "Passenger"),
        "alert_email": payload.get("alert_email", ""),
        "origin_station": payload.get("origin_station", ""),
        "hub_station": payload["hub_station"],
        "destination_station": payload.get("destination_station", ""),
        "inbound_train_number": str(payload["inbound_train_number"]),
        "inbound_train_name": payload.get("inbound_train_name", "Demo Inbound"),
        "connecting_train_number": str(payload["connecting_train_number"]),
        "connecting_train_name": payload.get("connecting_train_name", "Demo Connecting"),
        "scheduled_arrival": payload["scheduled_arrival"],
        "connecting_departure": payload["connecting_departure"],
        "incoming_delay_minutes": risk["incoming_delay_minutes"],
        "min_transfer_minutes": risk["min_transfer_minutes"],
        "fog_mode_enabled": bool(payload.get("fog_mode_enabled", True)),
        "fog_buffer_minutes": int(payload.get("fog_buffer_minutes", 10)),
        "data_source": payload.get("data_source", "USER_ENTERED_DEMO"),
        "risk": risk,
    }

    saved = repo.put_journey(record)
    alert_record = None

    if risk["should_alert"]:
        message = build_alert_message(saved, risk)
        sns_message_id = None
        delivery_status = "LOGGED_ONLY"
        if notifier is not None:
            sent = notifier.send_high_risk_alert(saved, risk)
            sns_message_id = sent.get("message_id")
            delivery_status = "SENT_VIA_SNS"

        alert_record = repo.record_alert(
            {
                "alert_id": f"ALT-{uuid.uuid4().hex[:8].upper()}",
                "journey_id": journey_id,
                "risk_level": risk["risk_level"],
                "subject": message["subject"],
                "body": message["body"],
                "recipient_email": saved.get("alert_email", ""),
                "sns_message_id": sns_message_id,
                "delivery_status": delivery_status,
            }
        )

    return saved, alert_record


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    method, path = _parse_route(event)

    if method == "OPTIONS":
        return _response(200, {"ok": True})

    if method == "GET" and path == "/health":
        return _response(
            200,
            {
                "status": "ok",
                "service": "fog-mode-api",
                "data_mode": "DEMO_DATA_NO_LIVE_TRAIN_API",
            },
        )

    try:
        repo = DynamoDBRepository()
        try:
            notifier: SNSNotifier | None = SNSNotifier()
        except ValueError:
            notifier = None

        if method == "GET" and path == "/journeys":
            return _response(200, {"journeys": repo.list_journeys()})

        if method == "GET" and path == "/alerts":
            return _response(200, {"alerts": repo.list_alerts()})

        if method == "POST" and path == "/seed-demo":
            seeded = []
            for demo in DEMO_JOURNEYS:
                saved, _ = _evaluate_and_save(repo, notifier=None, payload=demo, existing_id=demo["journey_id"])
                seeded.append(saved)
            return _response(201, {"seeded": len(seeded), "journeys": seeded})

        if method == "POST" and path == "/journeys":
            body = json.loads(event.get("body") or "{}")
            saved, alert = _evaluate_and_save(repo, notifier, body)
            return _response(201, {"journey": saved, "alert": alert})

        if method == "PUT" and path.startswith("/journeys/"):
            journey_id = path.split("/", 2)[2]
            existing = repo.get_journey(journey_id)
            if not existing:
                return _response(404, {"error": f"Journey {journey_id} not found"})
            updates = json.loads(event.get("body") or "{}")
            merged = {**existing, **updates}
            saved, alert = _evaluate_and_save(repo, notifier, merged, existing_id=journey_id)
            return _response(200, {"journey": saved, "alert": alert})

        if method == "DELETE" and path.startswith("/journeys/"):
            journey_id = path.split("/", 2)[2]
            repo.delete_journey(journey_id)
            return _response(200, {"deleted": journey_id})

        return _response(404, {"error": f"Route not found: {method} {path}"})

    except ValueError as exc:
        return _response(400, {"error": str(exc)})
    except Exception as exc:  # pragma: no cover - surfaced to CloudWatch logs
        return _response(500, {"error": "Internal server error", "detail": str(exc)})
