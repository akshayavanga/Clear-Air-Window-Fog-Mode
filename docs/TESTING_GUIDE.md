# Testing Guide – Fog Mode

## 1. Python Unit Tests (No AWS Account Needed)
Run the built-in `unittest` suite covering risk thresholds, negative buffers (already missed connections), invalid schedules, and SNS email subject length limits:

```bash
python3 -m unittest discover -s backend/tests -v
```

Expected result:
- `test_low_risk_with_generous_buffer` ... ok
- `test_medium_risk_inside_fog_safety_window` ... ok
- `test_high_risk_when_below_minimum_transfer` ... ok
- `test_high_risk_when_connection_already_missed` ... ok
- `test_invalid_schedule_raises_value_error` ... ok
- `test_sns_alert_subject_stays_within_limit` ... ok

## 2. React Dashboard MVP Manual Tests
1. Start the app with `npm run dev`.
2. Verify all 4 demo journeys (`DEMO-101` to `DEMO-104`) render with clear **Demo Data** labeling and risk labels (`LOW`, `MEDIUM`, `HIGH`).
3. Click **Add Journey**, enter a tight connection (for example arrival `08:00`, departure `08:45`, delay `38` min, min transfer `15` min), and confirm:
   - The new journey appears in the table classified as **HIGH**.
   - A simulated SNS email alert record is added to **Alerts Log**.
4. Use the inline **Delay (+ / -)** controls on a `LOW` journey until it crosses into `MEDIUM`, then `HIGH`, confirming the remaining buffer updates immediately.
5. Click **Run Check Now** to simulate one EventBridge Scheduler cycle and verify demo delay drift updates and new `HIGH`-risk alerts append without duplicating already-`HIGH` journeys.
6. Refresh the page and confirm changes persist in `localStorage`.
7. Click **Reset Demo** inside the dashboard header/toolbar to restore the initial 4 demo journeys.

## 3. Post-Deployment AWS Smoke Tests
Run only after `sam deploy --guided` succeeds:
1. `GET <API_BASE_URL>/health` returns `"data_mode": "DEMO_DATA_NO_LIVE_TRAIN_API"`.
2. `POST <API_BASE_URL>/seed-demo` populates 4 records in `FogModeJourneys`.
3. `POST <API_BASE_URL>/journeys` with a `HIGH`-risk delay creates a record in `FogModeAlerts` and delivers an SNS email.
4. Invoking `fog-mode-scheduler` updates `updated_at` timestamps in DynamoDB.
