"""
LSTM Anomaly Prediction Model
Trains on simulated health sequences and predicts future anomalies.
"""
import numpy as np
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

from tensorflow.keras.models import Sequential, load_model
from tensorflow.keras.layers import LSTM, Dense, Dropout
from tensorflow.keras.callbacks import EarlyStopping
from services.simulator import generate_health_record, USER_PROFILES

MODEL_PATH = "models/lstm_health.keras"
SEQ_LEN = 20  # Look back 20 readings to predict next


# ── Feature extraction ────────────────────────────────────────────────────────
def record_to_features(record: dict) -> list:
    """Convert a health record dict to a numeric feature vector."""
    activity_map = {"resting": 0, "sleeping": 1, "walking": 2, "jogging": 3, "running": 4}
    sleep_map = {"awake": 0, "light": 1, "deep": 2, "rem": 3}
    return [
        record["vitals"]["bpm"] / 200.0,
        record["vitals"]["spo2"] / 100.0,
        record["vitals"]["temperature_c"] / 42.0,
        activity_map.get(record["activity"]["activity_level"], 0) / 4.0,
        record["activity"]["steps_per_minute"] / 200.0,
        sleep_map.get(record["sleep"]["sleep_stage"], 0) / 3.0,
        float(record["is_anomaly"]),
    ]

N_FEATURES = 7


# ── Data generation ───────────────────────────────────────────────────────────
def generate_training_data(n_samples: int = 2000):
    """Generate synthetic sequences for training with balanced classes."""
    user_ids = list(USER_PROFILES.keys())
    X, y = [], []

    # Generate until we have balanced positive and negative classes
    pos_count, neg_count = 0, 0
    target_each = n_samples // 2

    while pos_count < target_each or neg_count < target_each:
        uid = np.random.choice(user_ids)
        sequence = [record_to_features(generate_health_record(uid)) for _ in range(SEQ_LEN + 1)]
        label = sequence[SEQ_LEN][-1]
        
        if label == 1.0 and pos_count < target_each:
            X.append(sequence[:SEQ_LEN])
            y.append(label)
            pos_count += 1
        elif label == 0.0 and neg_count < target_each:
            X.append(sequence[:SEQ_LEN])
            y.append(label)
            neg_count += 1

    return np.array(X, dtype=np.float32), np.array(y, dtype=np.float32)


# ── Model definition ──────────────────────────────────────────────────────────
def build_model() -> Sequential:
    model = Sequential([
        LSTM(64, input_shape=(SEQ_LEN, N_FEATURES), return_sequences=True),
        Dropout(0.2),
        LSTM(32),
        Dropout(0.2),
        Dense(16, activation="relu"),
        Dense(1, activation="sigmoid"),  # Binary: anomaly or not
    ])
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    return model


# ── Train ─────────────────────────────────────────────────────────────────────
def train_model(force_retrain: bool = False):
    if os.path.exists(MODEL_PATH) and not force_retrain:
        print("INFO: LSTM model already trained, loading from disk.")
        return load_model(MODEL_PATH)

    print("INFO: Generating training data...")
    X, y = generate_training_data(2000)
    split = int(len(X) * 0.8)
    X_train, X_val = X[:split], X[split:]
    y_train, y_val = y[:split], y[split:]

    print("INFO: Training LSTM model...")
    model = build_model()
    model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=15,
        batch_size=32,
        callbacks=[EarlyStopping(patience=3, restore_best_weights=True)],
        verbose=1,
    )
    os.makedirs("models", exist_ok=True)
    model.save(MODEL_PATH)
    print(f"INFO: Model saved to {MODEL_PATH}")
    return model


# ── Inference ─────────────────────────────────────────────────────────────────
class AnomalyPredictor:
    def __init__(self):
        self.model = None
        self.history: dict = {}  # user_id -> list of feature vectors

    def load(self):
        if os.path.exists(MODEL_PATH):
            self.model = load_model(MODEL_PATH)
            print("INFO: LSTM model loaded")
        else:
            print("WARN: No trained model found. Call train_model() first.")

    def update_history(self, user_id: str, record: dict):
        feats = record_to_features(record)
        if user_id not in self.history:
            self.history[user_id] = []
        self.history[user_id].append(feats)
        # Keep only last SEQ_LEN readings
        self.history[user_id] = self.history[user_id][-SEQ_LEN:]

    def predict(self, user_id: str) -> dict:
        """Predict anomaly probability for the next reading."""
        if self.model is None:
            return {"predicted_anomaly": False, "confidence": 0.0, "status": "model_not_loaded"}

        hist = self.history.get(user_id, [])
        if len(hist) == 0:
            return {"predicted_anomaly": False, "confidence": 0.0, "risk_level": "LOW", "status": "no_data"}
            
        if len(hist) < SEQ_LEN:
            # Pad with the oldest available reading instead of zeros to maintain biological realism
            pad = [hist[0]] * (SEQ_LEN - len(hist))
            hist = pad + hist

        seq = np.array([hist], dtype=np.float32)  # shape (1, SEQ_LEN, N_FEATURES)
        prob = float(self.model.predict(seq, verbose=0)[0][0])
        return {
            "predicted_anomaly": prob > 0.5,
            "confidence": round(prob, 4),
            "risk_level": "HIGH" if prob > 0.7 else "MEDIUM" if prob > 0.4 else "LOW",
            "status": "ok",
        }


# Singleton predictor
predictor = AnomalyPredictor()
