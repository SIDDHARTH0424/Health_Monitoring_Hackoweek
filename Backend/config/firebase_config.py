import firebase_admin
from firebase_admin import credentials, firestore

# Firebase web config (for reference)
FIREBASE_WEB_CONFIG = {
    "apiKey": "AIzaSyAp5ZuNp28bEQOs0wY3wI6YrvsIiMoTz14",
    "authDomain": "intelligent-health-monit-cbba8.firebaseapp.com",
    "projectId": "intelligent-health-monit-cbba8",
    "storageBucket": "intelligent-health-monit-cbba8.firebasestorage.app",
    "messagingSenderId": "751289573508",
    "appId": "1:751289573508:web:6bb06aebbd3dabd5afe2d1",
    "measurementId": "G-M980H49LY9"
}

PROJECT_ID = "intelligent-health-monit-cbba8"

def init_firebase():
    """Initialize Firebase Admin SDK using project ID (no service account needed for dev)."""
    if not firebase_admin._apps:
        try:
            # Try using service account if available
            cred = credentials.Certificate("config/serviceAccountKey.json")
            firebase_admin.initialize_app(cred)
        except Exception:
            # Fallback: initialize with just project ID (works for emulator / limited access)
            firebase_admin.initialize_app(options={"projectId": PROJECT_ID})
        print("✅ Firebase initialized")

def get_db():
    """Return Firestore client."""
    init_firebase()
    return firestore.client()
