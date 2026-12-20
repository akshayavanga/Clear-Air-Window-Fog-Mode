"""Amazon DynamoDB repository helper for Fog Mode.

Uses boto3 with IAM execution role credentials automatically provided by AWS
Lambda — never hardcode AWS access keys or secret keys in code.
"""

from __future__ import annotations

import os
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional

try:
    import boto3
    from botocore.exceptions import ClientError
except ImportError:  # Allows running pure unit tests without boto3 installed
    boto3 = None
    ClientError = Exception


def _to_dynamodb_safe(value: Any) -> Any:
    """Convert Python floats to Decimal for DynamoDB compatibility."""
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, dict):
        return {k: _to_dynamodb_safe(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_to_dynamodb_safe(v) for v in value]
    return value


def _from_dynamodb(value: Any) -> Any:
    """Convert DynamoDB Decimal values back to int/float for JSON responses."""
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    if isinstance(value, dict):
        return {k: _from_dynamodb(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_from_dynamodb(v) for v in value]
    return value


class DynamoDBRepository:
    """Thin wrapper over FogModeJourneys and FogModeAlerts tables."""

    def __init__(
        self,
        journeys_table_name: Optional[str] = None,
        alerts_table_name: Optional[str] = None,
        region_name: Optional[str] = None,
    ) -> None:
        if boto3 is None:
            raise RuntimeError("boto3 is required to connect to Amazon DynamoDB")

        self.journeys_table_name = journeys_table_name or os.environ.get(
            "JOURNEYS_TABLE_NAME", "FogModeJourneys"
        )
        self.alerts_table_name = alerts_table_name or os.environ.get(
            "ALERTS_TABLE_NAME", "FogModeAlerts"
        )
        region = region_name or os.environ.get("AWS_REGION", "ap-south-1")

        dynamodb = boto3.resource("dynamodb", region_name=region)
        self.journeys_table = dynamodb.Table(self.journeys_table_name)
        self.alerts_table = dynamodb.Table(self.alerts_table_name)

    def list_journeys(self) -> List[Dict[str, Any]]:
        response = self.journeys_table.scan()
        items = [_from_dynamodb(item) for item in response.get("Items", [])]
        items.sort(key=lambda item: item.get("scheduled_arrival", ""))
        return items

    def get_journey(self, journey_id: str) -> Optional[Dict[str, Any]]:
        response = self.journeys_table.get_item(Key={"journey_id": journey_id})
        item = response.get("Item")
        return _from_dynamodb(item) if item else None

    def put_journey(self, journey: Dict[str, Any]) -> Dict[str, Any]:
        record = dict(journey)
        record["updated_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        self.journeys_table.put_item(Item=_to_dynamodb_safe(record))
        return record

    def delete_journey(self, journey_id: str) -> None:
        self.journeys_table.delete_item(Key={"journey_id": journey_id})

    def record_alert(self, alert: Dict[str, Any]) -> Dict[str, Any]:
        record = dict(alert)
        record["sent_at"] = record.get("sent_at") or datetime.now(
            timezone.utc
        ).isoformat(timespec="seconds")
        self.alerts_table.put_item(Item=_to_dynamodb_safe(record))
        return record

    def list_alerts(self) -> List[Dict[str, Any]]:
        response = self.alerts_table.scan()
        items = [_from_dynamodb(item) for item in response.get("Items", [])]
        items.sort(key=lambda item: item.get("sent_at", ""), reverse=True)
        return items
