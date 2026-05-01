# 🏥 Intelligent Health Monitor — Backend

## Architecture

```
backend/
├── main.py                        # FastAPI app entry point
├── requirements.txt
├── config/
│   └── firebase_config.py         # Firebase init
├── models/
│   └── lstm_model.py              # LSTM anomaly predictor
├── routes/
│   └── api_routes.py              # Auth, health, alerts, export, admin routes
├── services/
│   ├── simulator.py               # Simulated health data generator
│   ├── alert_service.py           # Real-time anomaly alert pipeline
│   ├── export_service.py          # CSV/PDF export with anomaly highlights
│   └── firestore_service.py       # Firebase Firestore read/write
└── utils/
    ├── encryption.py              # AES-256-GCM encrypt/decrypt
    └── auth.py                    # JWT auth + RBAC
```

## Setup

```bash
pip install -r requirements.txt
```

### Firebase (optional for full persistence)
1. Firebase Console → Project Settings → Service Accounts
2. Generate private key → save as config/serviceAccountKey.json

### Environment Variables
```bash
export HEALTH_ENCRYPTION_KEY=$(python -c "import os; print(os.urandom(32).hex())")
export JWT_SECRET="your-strong-secret-here"
```

## Run

```bash
uvicorn main:app --reload --port 8000
```

Visit: http://localhost:8000/docs

---

## Demo Credentials
- alice@health.com / alice123 (user)
- admin@health.com / admin123 (admin)

## WebSocket
Connect to ws://localhost:8000/ws/live for live updates every 3 seconds.

## ML Training
POST /ml/train to start LSTM training in background, then GET /ml/status to check.
