"""
Intelligent Health Monitor — Main FastAPI Application
Wires together: simulator, encryption, alerts, LSTM predictions, WebSocket, auth, export, admin
"""
import asyncio
import json
from datetime import datetime
from typing import List

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from services.simulator import generate_all_users, generate_health_record, USER_PROFILES
from services.alert_service import process_alert, get_alerts, get_alert_stats
from utils.encryption import encrypt_data, decrypt_data
from routes.api_routes import auth_router, health_router, alerts_router, export_router, admin_router

# Try to load LSTM predictor (optional — graceful fallback if TF not ready)
try:
    from models.lstm_model import predictor as lstm_predictor
    lstm_predictor.load()
    ML_ENABLED = lstm_predictor.model is not None
except Exception as e:
    print(f"WARN: ML model not loaded: {e}")
    lstm_predictor = None
    ML_ENABLED = False

app = FastAPI(
    title="Intelligent Health Monitor API",
    version="2.0.0",
    description="Real-time health monitoring with LSTM anomaly prediction, AES-256 encryption, and role-based access."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(health_router)
app.include_router(alerts_router)
app.include_router(export_router)
app.include_router(admin_router)


# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active: List[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self.active:
            self.active.remove(ws)

    async def broadcast(self, data: dict):
        dead = []
        for ws in self.active:
            try:
                await ws.send_text(json.dumps(data))
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.active.remove(ws)


manager = ConnectionManager()

# In-memory state
latest_records: dict = {}
predictions: dict = {}


# Scheduler tick
async def simulate_tick():
    records = generate_all_users()
    new_alerts = []

    for record in records:
        user_id = record["user_id"]
        latest_records[user_id] = record

        ml_pred = {"predicted_anomaly": False, "confidence": 0.0, "risk_level": "LOW", "status": "disabled"}
        if ML_ENABLED and lstm_predictor:
            lstm_predictor.update_history(user_id, record)
            ml_pred = lstm_predictor.predict(user_id)
        predictions[user_id] = ml_pred

        triggered = process_alert(record, ml_prediction=ml_pred)
        if triggered:
            new_alerts.extend([{
                "user_id": user_id,
                "user_name": record.get("user_name"),
                **a
            } for a in triggered])

    await manager.broadcast({
        "type": "HEALTH_UPDATE",
        "data": list(latest_records.values()),
        "predictions": predictions,
        "new_alerts": new_alerts,
        "timestamp": datetime.utcnow().isoformat(),
        "ml_enabled": ML_ENABLED,
    })


scheduler = AsyncIOScheduler()

@app.on_event("startup")
async def startup():
    scheduler.add_job(simulate_tick, "interval", seconds=3)
    scheduler.start()
    print("SUCCESS: Health Monitor API started")
    print(f"INFO: ML Predictions: {'enabled' if ML_ENABLED else 'disabled'}")
    print("INFO: Simulator broadcasting every 3 seconds")

@app.on_event("shutdown")
async def shutdown():
    scheduler.shutdown()


# WebSocket endpoint
@app.websocket("/ws/live")
async def websocket_live(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        if latest_records:
            await websocket.send_text(json.dumps({
                "type": "HEALTH_UPDATE",
                "data": list(latest_records.values()),
                "predictions": predictions,
                "new_alerts": [],
                "timestamp": datetime.utcnow().isoformat(),
                "ml_enabled": ML_ENABLED,
            }))
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)


# Core REST endpoints
@app.get("/", tags=["System"])
def root():
    return {
        "status": "ok",
        "version": "2.0.0",
        "ml_enabled": ML_ENABLED,
        "active_ws_connections": len(manager.active),
        "simulated_users": len(USER_PROFILES),
    }

@app.get("/users", tags=["System"])
def get_users():
    return {"users": [{"user_id": uid, **p} for uid, p in USER_PROFILES.items()]}

@app.get("/health/{user_id}", tags=["Health"])
def get_user_health(user_id: str):
    record = latest_records.get(user_id)
    if not record:
        record = generate_health_record(user_id)
        latest_records[user_id] = record
    return {
        "record": record,
        "prediction": predictions.get(user_id, {}),
    }

@app.get("/health/{user_id}/encrypted", tags=["Health"])
def get_encrypted(user_id: str):
    record = latest_records.get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="No data yet")
    return {"user_id": user_id, "encrypted_data": encrypt_data(record)}

@app.post("/health/decrypt", tags=["Health"])
def decrypt_record(payload: dict):
    try:
        return decrypt_data(payload["encrypted_data"])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Decryption failed: {str(e)}")

@app.get("/health/{user_id}/history", tags=["Health"])
def get_prediction_history(user_id: str):
    if not ML_ENABLED or not lstm_predictor:
        return {"user_id": user_id, "history": [], "ml_enabled": False}
    hist = lstm_predictor.history.get(user_id, [])
    return {
        "user_id": user_id,
        "history_length": len(hist),
        "prediction": predictions.get(user_id, {})
    }

@app.get("/alerts/all", tags=["Alerts"])
def all_alerts(limit: int = 50):
    return {"alerts": get_alerts(limit=limit), "stats": get_alert_stats()}

@app.post("/ml/train", tags=["ML"])
async def train_lstm():
    asyncio.create_task(_train_background())
    return {"status": "training_started", "message": "LSTM training started in background. Check /ml/status"}

async def _train_background():
    global ML_ENABLED
    try:
        from models.lstm_model import train_model
        model = train_model()
        if lstm_predictor:
            lstm_predictor.model = model
        ML_ENABLED = True
        print("SUCCESS: LSTM training complete")
    except Exception as e:
        print(f"ERROR: LSTM training failed: {e}")

@app.get("/ml/status", tags=["ML"])
def ml_status():
    return {
        "ml_enabled": ML_ENABLED,
        "users_with_history": len(lstm_predictor.history) if lstm_predictor else 0,
        "latest_predictions": predictions,
    }
