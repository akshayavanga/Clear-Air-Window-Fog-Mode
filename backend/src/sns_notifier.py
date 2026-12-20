"""Amazon SNS email notification helper for HIGH-risk train connections."""

from __future__ import annotations

import os
from typing import Any, Dict, Optional

try:
    import boto3
except ImportError:
    boto3 = None


def build_alert_message(journey: Dict[str, Any], risk: Dict[str, Any]) -> Dict[str, str]:
    """Compose a clear plain-text email subject and body for Amazon SNS."""
    subject = (
        f"[Fog Mode HIGH Risk] {journey['inbound_train_number']} -> "
        f"{journey['connecting_train_number']} at {journey['hub_station']}"
    )
    # SNS email subject limit is 100 characters
    if len(subject) > 99:
        subject = subject[:96] + "..."

    body = "\n".join(
        [
            "Fog Mode Train Connection Risk Alert (DEMO DATA MVP)",
            "=" * 54,
            "",
            f"Journey ID:         {journey['journey_id']}",
            f"Hub Station:        {journey['hub_station']}",
            f"Inbound Train:      {journey['inbound_train_number']} ({journey.get('inbound_train_name', 'Demo')})",
            f"Connecting Train:   {journey['connecting_train_number']} ({journey.get('connecting_train_name', 'Demo')})",
            f"Scheduled Arrival:  {journey['scheduled_arrival']}",
            f"Reported Delay:     +{risk['incoming_delay_minutes']} min",
            f"Estimated Arrival:  {risk['estimated_arrival']}",
            f"Connecting Departs: {journey['connecting_departure']}",
            f"Buffer Remaining:   {risk['remaining_buffer_minutes']} min (min required: {risk['min_transfer_minutes']} min)",
            f"Risk Level:         {risk['risk_level']}",
            "",
            f"Assessment: {risk['reason']}",
            f"Next Step:  {risk['recommended_action']}",
            "",
            "Notice: This MVP uses clearly labeled demo schedules unless a verified",
            "live railway-status API has been connected by the team.",
        ]
    )
    return {"subject": subject, "body": body}


class SNSNotifier:
    """Publishes HIGH-risk alerts to an Amazon SNS Topic."""

    def __init__(
        self,
        topic_arn: Optional[str] = None,
        region_name: Optional[str] = None,
    ) -> None:
        if boto3 is None:
            raise RuntimeError("boto3 is required to publish to Amazon SNS")

        self.topic_arn = topic_arn or os.environ.get("SNS_TOPIC_ARN", "")
        if not self.topic_arn:
            raise ValueError("SNS_TOPIC_ARN environment variable is not configured")

        region = region_name or os.environ.get("AWS_REGION", "ap-south-1")
        self.client = boto3.client("sns", region_name=region)

    def send_high_risk_alert(
        self, journey: Dict[str, Any], risk: Dict[str, Any]
    ) -> Dict[str, Any]:
        payload = build_alert_message(journey, risk)
        response = self.client.publish(
            TopicArn=self.topic_arn,
            Subject=payload["subject"],
            Message=payload["body"],
        )
        return {
            "message_id": response.get("MessageId"),
            "subject": payload["subject"],
            "body": payload["body"],
        }
