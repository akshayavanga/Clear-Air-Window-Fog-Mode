# Fog Mode – Train Connection Risk Alert System

A beginner-friendly AWS serverless MVP built for the **AWS Winter Project-Building Challenge**. It helps passengers evaluate whether winter fog delays will cause them to miss a connecting train, classifies risk as `LOW`, `MEDIUM`, or `HIGH`, stores results in Amazon DynamoDB, runs periodic checks via Amazon EventBridge Scheduler, and sends Amazon SNS email alerts for `HIGH`-risk connections.

> **Important Honesty & Data Notice:** This MVP starts with **clearly labeled demo train schedules** because a verified live train-status API is not yet connected. No live train tracking is claimed. No AWS resources are deployed yet until you run the deployment steps in `docs/AWS_DEPLOYMENT_GUIDE.md` against your own AWS account.

## Project Structure

```text
.
├── backend/
│   ├── requirements.txt              # boto3 dependency for Lambda / local AWS calls
│   ├── src/
│   │   ├── risk_engine.py            # Pure Python LOW / MEDIUM / HIGH risk logic
│   │   ├── demo_data.py              # Clearly labeled sample winter fog train records
│   │   ├── dynamodb_repo.py          # DynamoDB read/write wrapper (IAM role auth only)
│   │   ├── sns_notifier.py           # Amazon SNS email subject/body builder & sender
│   │   ├── handler.py                # API Gateway Lambda handler (/journeys, /alerts, /seed-demo)
│   │   └── scheduler_handler.py      # EventBridge Scheduler Lambda handler
│   └── tests/
│       └── test_risk_engine.py       # Python unittest suite
├── infrastructure/
│   └── template.yaml                 # AWS SAM / CloudFormation template
├── docs/
│   ├── ARCHITECTURE.md               # Architecture diagram & risk rules
│   ├── AWS_DEPLOYMENT_GUIDE.md       # Step-by-step AWS deployment guide
│   └── TESTING_GUIDE.md              # Unit, local, and post-deploy testing checklist
├── src/                              # React + Tailwind dashboard MVP (browser demo mode)
└── README.md
```

## Quick Start (Local Development)

### 1. Run the Python Unit Tests
```bash
python3 -m unittest discover -s backend/tests -v
```

### 2. Run the React Dashboard MVP
```bash
npm install
npm run dev
```

In this preview environment, the dashboard runs in **Demo Mode** using `localStorage` and a TypeScript mirror of `backend/src/risk_engine.py`. It lets you:
- Add new train connections with scheduled arrival, connecting departure, delay, minimum transfer time, and Fog Mode cushion.
- Adjust delays interactively and watch risk transition between `LOW`, `MEDIUM`, and `HIGH`.
- Simulate an EventBridge Scheduler check cycle (`Run Check Now`).
- Inspect the generated Amazon SNS email alert payload in the `Alerts Log` view.
- Browse copy-ready Python backend modules, `infrastructure/template.yaml`, and AWS deployment checklists inside `AWS Code & Setup`.

### 3. Deploy to Your Own AWS Account
See [`docs/AWS_DEPLOYMENT_GUIDE.md`](docs/AWS_DEPLOYMENT_GUIDE.md) for step-by-step instructions using AWS SAM CLI (or the AWS Management Console). Never commit or hardcode AWS access keys.

## Risk Classification Rules

```text
planned_connection_minutes = connecting_departure - scheduled_arrival
remaining_buffer_minutes   = planned_connection_minutes - incoming_delay_minutes
active_fog_buffer          = fog_buffer_minutes if fog_mode_enabled else 0
required_safe_minutes      = min_transfer_minutes + active_fog_buffer + 15
```

| Risk Level | Condition | SNS Email Alert |
| --- | --- | --- |
| **HIGH** | `remaining_buffer_minutes < min_transfer_minutes` | **Yes** (sent when newly entering HIGH risk) |
| **MEDIUM** | `min_transfer_minutes <= remaining_buffer_minutes < required_safe_minutes` | No |
| **LOW** | `remaining_buffer_minutes >= required_safe_minutes` | No |
