from datetime import datetime
from config.firebase_config import get_db
from utils.encryption import encrypt_data, decrypt_data


def store_health_record(record: dict) -> str:
    """
    Encrypt and store a health record in Firestore.
    Returns the document ID.
    """
    db = get_db()
    user_id = record["user_id"]

    # Encrypt the full record
    encrypted_payload = encrypt_data(record)

    doc_ref = db.collection("health_records").document()
    doc_ref.set({
        "user_id": user_id,               # Stored plain for querying
        "timestamp": record["timestamp"], # Stored plain for sorting
        "is_anomaly": record["is_anomaly"],  # Stored plain for alerts
        "encrypted_data": encrypted_payload, # Everything else encrypted
        "created_at": datetime.utcnow().isoformat(),
    })
    return doc_ref.id


def get_latest_records(user_id: str, limit: int = 20) -> list:
    """
    Fetch and decrypt latest health records for a user.
    """
    db = get_db()
    docs = (
        db.collection("health_records")
        .where("user_id", "==", user_id)
        .order_by("timestamp", direction="DESCENDING")
        .limit(limit)
        .stream()
    )
    results = []
    for doc in docs:
        data = doc.to_dict()
        try:
            decrypted = decrypt_data(data["encrypted_data"])
            decrypted["doc_id"] = doc.id
            results.append(decrypted)
        except Exception as e:
            results.append({"error": str(e), "doc_id": doc.id})
    return results


def get_anomalies(user_id: str = None, limit: int = 50) -> list:
    """
    Fetch anomaly records (optionally filtered by user).
    """
    db = get_db()
    query = db.collection("health_records").where("is_anomaly", "==", True)
    if user_id:
        query = query.where("user_id", "==", user_id)
    query = query.order_by("timestamp", direction="DESCENDING").limit(limit)

    results = []
    for doc in query.stream():
        data = doc.to_dict()
        try:
            decrypted = decrypt_data(data["encrypted_data"])
            decrypted["doc_id"] = doc.id
            results.append(decrypted)
        except Exception as e:
            results.append({"error": str(e), "doc_id": doc.id})
    return results


def log_audit_event(event_type: str, user_id: str, admin_id: str, details: str):
    """
    Log an audit event for compliance tracking.
    """
    db = get_db()
    db.collection("audit_logs").add({
        "event_type": event_type,       # e.g. "data_export", "anomaly_view"
        "user_id": user_id,
        "admin_id": admin_id,
        "details": details,
        "timestamp": datetime.utcnow().isoformat(),
    })
