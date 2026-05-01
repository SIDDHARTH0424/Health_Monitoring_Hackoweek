"""
API Routes
Organized into: auth, health, alerts, export, admin, predictions
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.security import OAuth2PasswordRequestForm
import io

from utils.auth import (
    authenticate_user, create_access_token,
    get_current_user, require_admin, require_user
)
from utils.encryption import encrypt_data, decrypt_data
from services.alert_service import get_alerts, get_alert_stats
from services.export_service import export_csv, export_pdf

# ── Auth routes ───────────────────────────────────────────────────────────────
auth_router = APIRouter(prefix="/auth", tags=["Auth"])

@auth_router.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    token = create_access_token({"sub": user["email"], "role": user["role"]})
    return {"access_token": token, "token_type": "bearer", "role": user["role"], "name": user["name"]}

@auth_router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {k: v for k, v in current_user.items() if k != "hashed_password"}


# ── Health data routes ────────────────────────────────────────────────────────
health_router = APIRouter(prefix="/health", tags=["Health"])

@health_router.get("/{user_id}/records")
async def get_user_records(user_id: str, current_user: dict = Depends(require_user)):
    # Users can only see their own data unless admin
    if current_user["role"] != "admin" and current_user["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    # Returns from in-memory store via main.py latest_records
    return {"user_id": user_id, "message": "Use /health/{user_id} on main app for latest record"}


# ── Alert routes ──────────────────────────────────────────────────────────────
alerts_router = APIRouter(prefix="/alerts", tags=["Alerts"])

@alerts_router.get("/")
async def list_alerts(
    limit: int = 50,
    severity: str = None,
    current_user: dict = Depends(require_user)
):
    user_id = None if current_user["role"] == "admin" else current_user["user_id"]
    return {"alerts": get_alerts(user_id=user_id, limit=limit, severity=severity)}

@alerts_router.get("/stats")
async def alert_stats(current_user: dict = Depends(require_admin)):
    return get_alert_stats()


# ── Export routes ─────────────────────────────────────────────────────────────
export_router = APIRouter(prefix="/export", tags=["Export"])

@export_router.post("/csv")
async def export_to_csv(payload: dict, current_user: dict = Depends(require_user)):
    """
    Body: { "records": [ ...list of raw health records... ] }
    Returns CSV file download.
    """
    records = payload.get("records", [])
    csv_bytes = export_csv(records)
    return StreamingResponse(
        io.BytesIO(csv_bytes),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=health_export_{current_user['user_id']}.csv"}
    )

@export_router.post("/pdf")
async def export_to_pdf(payload: dict, current_user: dict = Depends(require_user)):
    """
    Body: { "records": [ ...list of raw health records... ] }
    Returns PDF file download.
    """
    records = payload.get("records", [])
    pdf_bytes = export_pdf(records, user_name=current_user["name"])
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=health_report_{current_user['user_id']}.pdf"}
    )


# ── Admin routes ──────────────────────────────────────────────────────────────
admin_router = APIRouter(prefix="/admin", tags=["Admin"])

# In-memory audit log (swap with Firestore in production)
_audit_log: list = []

def log_audit(event: str, admin_id: str, target_user: str, details: str):
    from datetime import datetime
    _audit_log.append({
        "event": event,
        "admin_id": admin_id,
        "target_user": target_user,
        "details": details,
        "timestamp": datetime.utcnow().isoformat(),
    })
    if len(_audit_log) > 1000:
        _audit_log[:] = _audit_log[-1000:]

@admin_router.get("/audit-logs")
async def get_audit_logs(limit: int = 100, current_user: dict = Depends(require_admin)):
    log_audit("VIEW_AUDIT_LOGS", current_user["user_id"], "system", "Admin viewed audit logs")
    return {"logs": list(reversed(_audit_log))[:limit], "total": len(_audit_log)}

@admin_router.get("/users")
async def list_all_users(current_user: dict = Depends(require_admin)):
    from utils.auth import FAKE_USERS_DB
    log_audit("LIST_USERS", current_user["user_id"], "all", "Admin listed all users")
    return {"users": [
        {k: v for k, v in u.items() if k != "hashed_password"}
        for u in FAKE_USERS_DB.values()
    ]}

@admin_router.get("/anomaly-report")
async def anomaly_report(current_user: dict = Depends(require_admin)):
    log_audit("VIEW_ANOMALY_REPORT", current_user["user_id"], "all", "Admin viewed anomaly report")
    stats = get_alert_stats()
    return {"stats": stats, "recent_alerts": get_alerts(limit=20, severity="CRITICAL")}


# ── Simulation control ─────────────────────────────────────────────────────────
# Shared state: force anomaly injection globally
_simulation_state = {"force_anomaly": False}

@admin_router.post("/simulate/toggle")
async def toggle_anomaly_simulation(current_user: dict = Depends(require_admin)):
    """Toggle forced anomaly injection across all simulated users."""
    _simulation_state["force_anomaly"] = not _simulation_state["force_anomaly"]
    state = _simulation_state["force_anomaly"]
    log_audit(
        "SIMULATION_TOGGLE",
        current_user["user_id"],
        "all",
        f"Admin {'ENABLED' if state else 'DISABLED'} forced anomaly simulation"
    )
    # Patch the simulator's anomaly probability dynamically
    from services import simulator as sim_module
    if state:
        sim_module.should_inject_anomaly = lambda: True
    else:
        sim_module.should_inject_anomaly = lambda: __import__('random').random() < 0.05
    return {"force_anomaly": state, "message": f"Simulation {'ENABLED' if state else 'DISABLED'}"}

@admin_router.get("/simulate/status")
async def simulation_status(current_user: dict = Depends(require_admin)):
    """Get current simulation state."""
    return _simulation_state

@admin_router.post("/seed")
async def seed_data(current_user: dict = Depends(require_admin)):
    """Trigger a fresh data generation cycle for all users immediately."""
    from services.simulator import generate_all_users
    from services.alert_service import process_alert
    records = generate_all_users()
    triggered_count = 0
    for record in records:
        alerts = process_alert(record)
        triggered_count += len(alerts)
    log_audit("DATA_SEED", current_user["user_id"], "all", f"Admin seeded {len(records)} records, {triggered_count} alerts triggered")
    return {
        "seeded": len(records),
        "alerts_triggered": triggered_count,
        "users": [r["user_id"] for r in records]
    }
