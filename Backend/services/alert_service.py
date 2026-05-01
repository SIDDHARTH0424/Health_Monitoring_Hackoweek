"""
Real-Time Alert Service
Detects anomalies, sends encrypted notifications, logs alerts.
"""
from datetime import datetime
from utils.encryption import encrypt_data

# In-memory alert store (swap with Firestore in production)
_alert_store: list = []

# Alert thresholds
THRESHOLDS = {
    "bpm_high": 120,
    "bpm_low": 50,
    "spo2_low": 92.0,
    "temperature_high": 38.5,
    "temperature_low": 35.0,
}


def check_vitals(record: dict) -> list:
    """
    Evaluate vitals against thresholds.
    Returns list of triggered alert dicts.
    """
    vitals = record.get("vitals", {})
    triggered = []

    bpm = vitals.get("bpm", 0)
    spo2 = vitals.get("spo2", 100)
    temp = vitals.get("temperature_c", 36.6)

    if bpm > THRESHOLDS["bpm_high"]:
        triggered.append({
            "type": "HIGH_BPM",
            "severity": "CRITICAL" if bpm > 150 else "WARNING",
            "message": f"High heart rate detected: {bpm} BPM",
            "value": bpm,
        })
    if bpm < THRESHOLDS["bpm_low"]:
        triggered.append({
            "type": "LOW_BPM",
            "severity": "CRITICAL" if bpm < 40 else "WARNING",
            "message": f"Low heart rate detected: {bpm} BPM",
            "value": bpm,
        })
    if spo2 < THRESHOLDS["spo2_low"]:
        triggered.append({
            "type": "LOW_SPO2",
            "severity": "CRITICAL" if spo2 < 88 else "WARNING",
            "message": f"Low blood oxygen: {spo2}%",
            "value": spo2,
        })
    if temp > THRESHOLDS["temperature_high"]:
        triggered.append({
            "type": "HIGH_TEMP",
            "severity": "WARNING",
            "message": f"Elevated temperature: {temp}°C",
            "value": temp,
        })
    if temp < THRESHOLDS["temperature_low"]:
        triggered.append({
            "type": "LOW_TEMP",
            "severity": "WARNING",
            "message": f"Low temperature: {temp}°C",
            "value": temp,
        })
    return triggered


def process_alert(record: dict, ml_prediction: dict = None) -> list:
    """
    Full alert pipeline:
    1. Check rule-based thresholds
    2. Incorporate ML prediction
    3. Encrypt and store alert
    Returns list of alert payloads (encrypted).
    """
    alerts = check_vitals(record)

    # Add ML-based alert if model predicts high risk
    if ml_prediction and ml_prediction.get("risk_level") == "HIGH":
        alerts.append({
            "type": "ML_PREDICTION",
            "severity": "WARNING",
            "message": f"LSTM model predicts anomaly risk (confidence: {ml_prediction['confidence']*100:.1f}%)",
            "value": ml_prediction["confidence"],
        })

    for alert in alerts:
        payload = {
            "user_id": record["user_id"],
            "user_name": record.get("user_name", "Unknown"),
            "alert": alert,
            "timestamp": datetime.utcnow().isoformat(),
            "vitals_snapshot": record.get("vitals", {}),
        }
        encrypted_payload = encrypt_data(payload)
        stored = {
            "user_id": record["user_id"],
            "severity": alert["severity"],
            "type": alert["type"],
            "timestamp": payload["timestamp"],
            "encrypted_payload": encrypted_payload,
            # Keep plain summary for quick display
            "summary": alert["message"],
        }
        _alert_store.append(stored)

    # Keep store bounded
    if len(_alert_store) > 500:
        _alert_store[:] = _alert_store[-500:]

    return alerts


def get_alerts(user_id: str = None, limit: int = 50, severity: str = None) -> list:
    """Retrieve recent alerts, optionally filtered."""
    results = _alert_store[:]
    if user_id:
        results = [a for a in results if a["user_id"] == user_id]
    if severity:
        results = [a for a in results if a["severity"] == severity]
    return list(reversed(results))[:limit]


def get_alert_stats() -> dict:
    """Summary stats for admin panel."""
    total = len(_alert_store)
    critical = sum(1 for a in _alert_store if a["severity"] == "CRITICAL")
    warning = sum(1 for a in _alert_store if a["severity"] == "WARNING")
    by_type: dict = {}
    for a in _alert_store:
        by_type[a["type"]] = by_type.get(a["type"], 0) + 1
    return {
        "total": total,
        "critical": critical,
        "warning": warning,
        "by_type": by_type,
    }
