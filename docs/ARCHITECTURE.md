# Fog Mode – Architecture Diagram

> Note: AWS resources shown below are defined in `infrastructure/template.yaml` and are **not** deployed until you run the deployment steps in your AWS account.

## System Flow (Mermaid)

```mermaid
flowchart LR
  User["Passenger / Student Team"] --> UI["React Dashboard MVP"]
  UI -->|"HTTP JSON (REST)"| APIGW["Amazon API Gateway (HTTP API)"]
  APIGW --> ApiFn["AWS Lambda: fog-mode-api (Python 3.12)"]

  Sched["Amazon EventBridge Scheduler\n(rate: 15 minutes)"] --> SchedFn["AWS Lambda: fog-mode-scheduler (Python 3.12)"]

  ApiFn --> Engine["Shared Python Risk Engine\nrisk_engine.py"]
  SchedFn --> Engine

  ApiFn <--> JDB[("Amazon DynamoDB\nFogModeJourneys")]
  ApiFn --> ADB[("Amazon DynamoDB\nFogModeAlerts")]
  SchedFn <--> JDB
  SchedFn --> ADB

  ApiFn -->|"HIGH risk"| SNS["Amazon SNS Topic\nfog-mode-high-risk-alerts"]
  SchedFn -->|"Newly HIGH risk"| SNS
  SNS --> Email["Subscriber Email Inbox"]
```

## ASCII Overview

```text
+-----------------+     HTTPS      +-----------------+     +-----------------------+
| React Dashboard | -------------> |   API Gateway   | --> | Lambda: fog-mode-api  |
|   (Demo MVP)    |                |   (HTTP API)    |     |   (risk_engine.py)    |
+-----------------+                +-----------------+     +-----------+-----------+
                                                                       |
                                                     read/write        v
+-------------------------+        +-----------------------+     +-----------------+
|  EventBridge Scheduler  | -----> |  Lambda: fog-mode-    | <-> |    DynamoDB     |
|   (every 15 minutes)    |        |      scheduler        |     | Journeys/Alerts |
+-------------------------+        +-----------+-----------+     +-----------------+
                                               |
                                               | HIGH risk
                                               v
                                      +-----------------+
                                      |   Amazon SNS    | --> Email Alert
                                      |  Email Topic    |
                                      +-----------------+
```

## Security & Cost Design for Students
- **No hardcoded credentials**: Both Lambda functions assume least-privilege IAM execution roles provisioned by SAM.
- **Pay-per-request DynamoDB**: Zero idle cost on Free Tier / student accounts (`PAY_PER_REQUEST`).
- **Alert deduplication**: The EventBridge Scheduler Lambda only publishes an SNS email when a journey *transitions* into `HIGH` risk (`previous_level != "HIGH"`), preventing inbox spam every 15 minutes.
- **Demo data safety**: Demo records carry `"data_source": "DEMO_DATA"` so you can replace them cleanly once you obtain access to a verified live railway status API.
