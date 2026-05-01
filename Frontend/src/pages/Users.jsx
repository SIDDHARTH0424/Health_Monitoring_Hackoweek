import React, { useState } from "react";
import { useLiveData } from "../hooks/useLiveData";
import UserDetail from "../components/UserDetail";
import "./Users.css";

export default function Users() {
  const { healthData, predictions } = useLiveData();
  const [selected, setSelected] = useState(null);
  const users = Object.values(healthData);

  return (
    <div className="users-page">
      <div className="page-header">
        <h1 className="page-title">◈ USERS</h1>
        <p className="page-sub">Simulated patient profiles · Click any row for live detail</p>
      </div>

      <div className="users-table">
        <div className="ut-header">
          <span>PATIENT</span>
          <span>BPM</span>
          <span>SPO₂</span>
          <span>TEMP</span>
          <span>ACTIVITY</span>
          <span>SLEEP</span>
          <span>ML RISK</span>
          <span>STATUS</span>
        </div>

        {users.length === 0 ? (
          <div className="ut-empty">
            <div className="empty-spinner" />
            <span>Waiting for live data...</span>
          </div>
        ) : (
          users.map((u, i) => {
            const pred = predictions[u.user_id];
            const riskLevel = pred?.risk_level || "—";
            return (
              <div
                key={u.user_id}
                className={`ut-row ${u.is_anomaly ? "anomaly" : ""}`}
                onClick={() => setSelected(u.user_id)}
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <span className="ut-user">
                  <span className="ut-avatar">{u.user_name?.[0]}</span>
                  <span>
                    <div className="ut-name">{u.user_name}</div>
                    <div className="ut-id">{u.user_id}</div>
                  </span>
                </span>
                <span className={`ut-bpm ${u.vitals.bpm > 120 || u.vitals.bpm < 50 ? "bad" : ""}`}>
                  {u.vitals.bpm}
                </span>
                <span className={`ut-val ${u.vitals.spo2 < 92 ? "bad" : ""}`}>
                  {u.vitals.spo2}%
                </span>
                <span className={`ut-val ${u.vitals.temperature_c > 38.5 ? "bad" : ""}`}>
                  {u.vitals.temperature_c}°C
                </span>
                <span className="ut-tag">{u.activity.activity_level}</span>
                <span className="ut-tag">{u.sleep.sleep_stage}</span>
                <span className={`ut-risk risk-${riskLevel.toLowerCase()}`}>
                  {riskLevel}
                  {pred && <span className="ut-conf"> {(pred.confidence * 100).toFixed(0)}%</span>}
                </span>
                <span className={`ut-status ${u.is_anomaly ? "anomaly" : "normal"}`}>
                  {u.is_anomaly ? "⚡ ALERT" : "✓ NORMAL"}
                </span>
              </div>
            );
          })
        )}
      </div>

      {selected && (
        <UserDetail
          userId={selected}
          record={healthData[selected]}
          prediction={predictions[selected]}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
