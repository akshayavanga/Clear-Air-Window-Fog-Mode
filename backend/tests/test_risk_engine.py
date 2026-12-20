"""Unit tests for the Fog Mode connection risk engine."""

import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src")))

from risk_engine import RISK_HIGH, RISK_LOW, RISK_MEDIUM, calculate_connection_risk  # noqa: E402
from sns_notifier import build_alert_message  # noqa: E402


class TestRiskEngine(unittest.TestCase):
    def test_low_risk_with_generous_buffer(self) -> None:
        result = calculate_connection_risk(
            scheduled_arrival="2026-12-21T08:00",
            connecting_departure="2026-12-21T09:30",
            incoming_delay_minutes=20,
            min_transfer_minutes=15,
            fog_mode_enabled=True,
            fog_buffer_minutes=10,
        )
        self.assertEqual(result.planned_connection_minutes, 90)
        self.assertEqual(result.remaining_buffer_minutes, 70)
        self.assertEqual(result.risk_level, RISK_LOW)
        self.assertFalse(result.should_alert)

    def test_medium_risk_inside_fog_safety_window(self) -> None:
        result = calculate_connection_risk(
            scheduled_arrival="2026-12-21T08:00",
            connecting_departure="2026-12-21T09:00",
            incoming_delay_minutes=30,
            min_transfer_minutes=15,
            fog_mode_enabled=True,
            fog_buffer_minutes=10,
        )
        self.assertEqual(result.remaining_buffer_minutes, 30)
        self.assertEqual(result.risk_level, RISK_MEDIUM)
        self.assertFalse(result.should_alert)

    def test_high_risk_when_below_minimum_transfer(self) -> None:
        result = calculate_connection_risk(
            scheduled_arrival="2026-12-21T08:00",
            connecting_departure="2026-12-21T08:50",
            incoming_delay_minutes=40,
            min_transfer_minutes=15,
            fog_mode_enabled=True,
            fog_buffer_minutes=10,
        )
        self.assertEqual(result.remaining_buffer_minutes, 10)
        self.assertEqual(result.risk_level, RISK_HIGH)
        self.assertTrue(result.should_alert)

    def test_high_risk_when_connection_already_missed(self) -> None:
        result = calculate_connection_risk(
            scheduled_arrival="2026-12-21T08:00",
            connecting_departure="2026-12-21T08:40",
            incoming_delay_minutes=55,
            min_transfer_minutes=15,
        )
        self.assertEqual(result.remaining_buffer_minutes, -15)
        self.assertEqual(result.estimated_arrival, "2026-12-21T08:55")
        self.assertEqual(result.risk_level, RISK_HIGH)
        self.assertTrue(result.should_alert)

    def test_invalid_schedule_raises_value_error(self) -> None:
        with self.assertRaises(ValueError):
            calculate_connection_risk(
                scheduled_arrival="2026-12-21T10:00",
                connecting_departure="2026-12-21T09:30",
                incoming_delay_minutes=0,
            )

    def test_sns_alert_subject_stays_within_limit(self) -> None:
        journey = {
            "journey_id": "DEMO-999",
            "hub_station": "A Very Long Junction Station Name For Testing SNS Limits",
            "inbound_train_number": "12420",
            "connecting_train_number": "22436",
            "scheduled_arrival": "2026-12-21T07:15",
            "connecting_departure": "2026-12-21T08:10",
        }
        risk = calculate_connection_risk(
            scheduled_arrival=journey["scheduled_arrival"],
            connecting_departure=journey["connecting_departure"],
            incoming_delay_minutes=48,
        ).to_dict()
        msg = build_alert_message(journey, risk)
        self.assertLessEqual(len(msg["subject"]), 100)
        self.assertIn("HIGH", msg["body"])


if __name__ == "__main__":
    unittest.main()
