import React from "react";
import "./UserCard.css";

function getRiskColor(risk) {
  if (risk === "HIGH") return "var(--red)";
  if (risk === "MEDIUM") return "var(--amber)";
  return "var(--green)";
}

function getBpmStatus(bpm) {
  if (bpm > 120 || bpm < 50) return "critical";
  if (bpm > 100 || bpm < 55) return "warning";
  return "normal";
}

export default function UserCard({ record, prediction, onClick }) {
  if (!record) return null;
  const { user_name, vitals, activity, sleep, is_anomaly } = record;
  const bpmStatus = getBpmStatus(vitals.bpm);
  const riskColor = getRiskColor(prediction?.risk_level);

  return (
    <div
      className={`user-card ${is_anomaly ? "anomaly" : ""}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
    >
      {/* Header */}
      <div className="uc-header">
        <div className="uc-avatar">{user_name?.[0]?.toUpperCase()}</div>
        <div className="uc-name-block">
          <div className="uc-name">{user_name}</div>
          <div className="uc-id">{record.user_id}</div>
        </div>
        {is_anomaly && <div className="uc-anomaly-badge">⚡ ALERT</div>}
      </div>

      {/* BPM — main metric */}
      <div className={`uc-bpm-block ${bpmStatus}`}>
        <div className="uc-bpm-value">{vitals.bpm}</div>
        <div className="uc-bpm-label">BPM</div>
        <div className="uc-bpm-bar">
          <div
            className="uc-bpm-fill"
            style={{ width: `${Math.min(100, (vitals.bpm / 200) * 100)}%` }}
          />
        </div>
      </div>

      {/* Secondary vitals */}
      <div className="uc-vitals-row">
        <div className="uc-vital">
          <div className="uc-vital-label">SpO₂</div>
          <div className={`uc-vital-value ${vitals.spo2 < 92 ? "critical" : ""}`}>
            {vitals.spo2}%
          </div>
        </div>
        <div className="uc-vital">
          <div className="uc-vital-label">TEMP</div>
          <div className={`uc-vital-value ${vitals.temperature_c > 38.5 ? "warning" : ""}`}>
            {vitals.temperature_c}°C
          </div>
        </div>
        <div className="uc-vital">
          <div className="uc-vital-label">ACTIVITY</div>
          <div className="uc-vital-value">{activity.activity_level}</div>
        </div>
        <div className="uc-vital">
          <div className="uc-vital-label">SLEEP</div>
          <div className="uc-vital-value">{sleep.sleep_stage}</div>
        </div>
      </div>

      {/* ML prediction */}
      {prediction?.status !== "disabled" && (
        <div className="uc-prediction">
          <span className="uc-pred-label">ML RISK</span>
          <div className="uc-pred-bar-bg">
            <div
              className="uc-pred-bar-fill"
              style={{
                width: `${(prediction?.confidence || 0) * 100}%`,
                background: riskColor,
              }}
            />
          </div>
          <span className="uc-pred-pct" style={{ color: riskColor }}>
            {prediction?.risk_level || "—"}
          </span>
        </div>
      )}

      {/* Timestamp */}
      <div className="uc-time">
        {new Date(record.timestamp).toLocaleTimeString()}
      </div>
    </div>
  );
}
