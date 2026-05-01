import random
import time
from datetime import datetime
from typing import Optional

# Simulated user profiles with different health baselines
USER_PROFILES = {
    "user_001": {"name": "Alice", "baseline_bpm": 72, "baseline_spo2": 98, "age": 28},
    "user_002": {"name": "Bob",   "baseline_bpm": 80, "baseline_spo2": 97, "age": 45},
    "user_003": {"name": "Carol", "baseline_bpm": 65, "baseline_spo2": 99, "age": 35},
    "user_004": {"name": "Dave",  "baseline_bpm": 88, "baseline_spo2": 96, "age": 52},
    "user_005": {"name": "Eve",   "baseline_bpm": 70, "baseline_spo2": 98, "age": 31},
}

SLEEP_STAGES = ["awake", "light", "deep", "rem"]
ACTIVITY_LEVELS = ["resting", "walking", "jogging", "running", "sleeping"]


def generate_bpm(baseline: int, inject_anomaly: bool = False) -> int:
    """Generate realistic BPM with noise. Optionally inject a spike."""
    if inject_anomaly:
        # Simulate tachycardia or bradycardia
        anomaly_type = random.choice(["high", "low"])
        if anomaly_type == "high":
            return random.randint(130, 175)  # Dangerously high
        else:
            return random.randint(35, 48)    # Dangerously low
    noise = random.gauss(0, 4)
    return max(40, min(200, int(baseline + noise)))


def generate_spo2(baseline: int, inject_anomaly: bool = False) -> float:
    """Generate blood oxygen level."""
    if inject_anomaly:
        return round(random.uniform(85.0, 91.0), 1)  # Hypoxia range
    noise = random.gauss(0, 0.5)
    return round(max(90.0, min(100.0, baseline + noise)), 1)


def generate_activity() -> dict:
    """Generate activity and step data."""
    activity = random.choice(ACTIVITY_LEVELS)
    steps_per_min = {
        "resting": 0, "sleeping": 0,
        "walking": random.randint(80, 110),
        "jogging": random.randint(140, 170),
        "running": random.randint(170, 200),
    }
    return {
        "activity_level": activity,
        "steps_per_minute": steps_per_min[activity],
        "calories_burned": round(steps_per_min[activity] * 0.04, 2),
    }


def generate_sleep_data() -> dict:
    """Generate sleep stage and quality."""
    stage = random.choice(SLEEP_STAGES)
    quality_map = {"awake": 0, "light": 40, "deep": 90, "rem": 80}
    return {
        "sleep_stage": stage,
        "sleep_quality_score": quality_map[stage] + random.randint(-5, 5),
    }


def should_inject_anomaly() -> bool:
    """5% chance of anomaly per reading — realistic simulation."""
    return random.random() < 0.05


def generate_health_record(user_id: str) -> dict:
    """
    Generate a complete simulated health record for a user.
    Returns raw (unencrypted) dict — encryption handled by caller.
    """
    profile = USER_PROFILES.get(user_id, USER_PROFILES["user_001"])
    inject = should_inject_anomaly()

    bpm = generate_bpm(profile["baseline_bpm"], inject_anomaly=inject)
    spo2 = generate_spo2(profile["baseline_spo2"], inject_anomaly=inject)
    activity = generate_activity()
    sleep = generate_sleep_data()

    # Determine anomaly flags
    anomalies = []
    if bpm > 120 or bpm < 50:
        anomalies.append(f"Abnormal BPM: {bpm}")
    if spo2 < 92:
        anomalies.append(f"Low SpO2: {spo2}%")

    return {
        "user_id": user_id,
        "user_name": profile["name"],
        "timestamp": datetime.utcnow().isoformat(),
        "vitals": {
            "bpm": bpm,
            "spo2": spo2,
            "temperature_c": round(random.gauss(36.6, 0.3), 1),
        },
        "activity": activity,
        "sleep": sleep,
        "anomalies": anomalies,
        "is_anomaly": len(anomalies) > 0,
        "simulated": True,
    }


def generate_all_users() -> list:
    """Generate one health record per simulated user."""
    return [generate_health_record(uid) for uid in USER_PROFILES.keys()]
