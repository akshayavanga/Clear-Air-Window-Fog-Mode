# Step-by-Step AWS Deployment Guide

Follow these steps to deploy **Fog Mode** to your own AWS account. Until you complete these steps and run the smoke tests below, AWS services are **not** deployed.

## Prerequisites
1. An AWS account (Free Tier is sufficient for this MVP).
2. **AWS CLI** installed and configured with `aws configure` (never put keys in source code!).
3. **AWS SAM CLI** installed (`sam --version`).
4. **Python 3.12+** installed.
5. Recommended region: `ap-south-1` (Mumbai) or your closest AWS region.

## Step 1: Verify Python Tests Locally
```bash
python3 -m unittest discover -s backend/tests -v
```
Confirm all tests pass before packaging.

## Step 2: Build the SAM Application
```bash
sam build --template-file infrastructure/template.yaml
```
This packages `backend/src/` for both `fog-mode-api` and `fog-mode-scheduler`.

## Step 3: Deploy with Guided Prompts
```bash
sam deploy --guided
```
Recommended answers:
- **Stack Name**: `fog-mode-mvp`
- **AWS Region**: `ap-south-1`
- **Parameter AlertEmail**: `<your-real-email@example.com>`
- **Parameter ScheduleExpression**: `rate(15 minutes)`
- **Confirm changes before deploy**: `Y`
- **Allow SAM CLI IAM role creation**: `Y`
- **Disable rollback**: `N`

Wait until deployment finishes and copy the `ApiBaseUrl` printed in the **Outputs** section.

## Step 4: Confirm Your Amazon SNS Email Subscription
1. Open the inbox for the `AlertEmail` you entered.
2. Find the email titled **AWS Notification - Subscription Confirmation**.
3. Click **Confirm subscription**. Without this click, Amazon SNS will not deliver `HIGH`-risk alerts.

## Step 5: Seed Clearly Labeled Demo Data
Replace `<API_BASE_URL>` with the `ApiBaseUrl` output from Step 3:
```bash
curl -X POST "<API_BASE_URL>/seed-demo"
curl "<API_BASE_URL>/journeys"
```
Verify you see `DEMO-101` through `DEMO-104` stored in `FogModeJourneys` in the DynamoDB Console.

## Step 6: Trigger a Test HIGH-Risk SNS Email Alert
```bash
curl -X POST "<API_BASE_URL>/journeys" \
  -H "Content-Type: application/json" \
  -d '{
    "passenger_name": "Smoke Test",
    "alert_email": "you@example.com",
    "origin_station": "New Delhi (NDLS)",
    "hub_station": "Kanpur Central (CNB)",
    "destination_station": "Lucknow (LKO)",
    "inbound_train_number": "12420",
    "connecting_train_number": "22436",
    "scheduled_arrival": "2026-12-21T07:15",
    "connecting_departure": "2026-12-21T08:00",
    "incoming_delay_minutes": 40,
    "min_transfer_minutes": 15,
    "fog_mode_enabled": true,
    "fog_buffer_minutes": 10
  }'
```
You should receive a `[Fog Mode HIGH Risk]` email from Amazon SNS within seconds, and see a new row in `FogModeAlerts`.

## Step 7: Verify EventBridge Scheduler
1. Open **Amazon EventBridge -> Schedules** in the AWS Console.
2. Confirm `fog-mode-periodic-risk-check` is `Enabled` (`rate(15 minutes)`).
3. Wait 15 minutes (or invoke `fog-mode-scheduler` from the Lambda Console **Test** tab with `{"simulate_demo_drift": true}`).
4. Check CloudWatch Logs (`/aws/lambda/fog-mode-scheduler`) for execution output.

## Step 8: Connect the React Dashboard (Optional)
Create a `.env` file in the project root (never commit it):
```bash
VITE_API_BASE_URL=https://<your-api-id>.execute-api.ap-south-1.amazonaws.com
```
Restart `npm run dev`. When connecting a live API, update `src/services/` to fetch from `VITE_API_BASE_URL` instead of local demo storage.

## Cleanup (Stop Any Future Charges)
```bash
sam delete --stack-name fog-mode-mvp
```
