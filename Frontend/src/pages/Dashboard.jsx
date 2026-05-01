import React, { useState } from "react";
import { useLiveData } from "../hooks/useLiveData";
import UserCard from "../components/UserCard";
import UserDetail from "../components/UserDetail";
import "./Dashboard.css";

export default function Dashboard() {
  const { healthData, predictions, alerts, connected, mlEnabled } = useLiveData();
  const [selectedUser, setSelectedUser] = useState(null);

  const users = Object.values(healthData);
  const totalAnomalies = users.filter((u) => u.is_anomaly).length;
  const avgBpm = users.length
    ? Math.round(users.reduce((s, u) => s + u.vitals.bpm, 0) / users.length)
    : "--";
  const criticalAlerts = alerts.filter((a) => a.severity === "CRITICAL").length;

  return (
    <div className="dashboard">
      {/* Top stats bar */}
      <div className="stats-bar">
        <div className="stat-card">
          <div className="stat-label">MONITORED</div>
          <div className="stat-value cyan">{users.length}</div>
          <div className="stat-sub">USERS</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">AVG BPM</div>
          <div className="stat-value">{avgBpm}</div>
          <div className="stat-sub">LIVE</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">ANOMALIES</div>
          <div className={`stat-value ${totalAnomalies > 0 ? "red" : "green"}`}>
            {totalAnomalies}
          </div>
          <div className="stat-sub">ACTIVE</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">CRITICAL</div>
          <div className={`stat-value ${criticalAlerts > 0 ? "red" : "green"}`}>
            {criticalAlerts}
          </div>
          <div className="stat-sub">ALERTS</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">ML ENGINE</div>
          <div className={`stat-value ${mlEnabled ? "cyan" : "amber"}`}>
            {mlEnabled ? "ON" : "OFF"}
          </div>
          <div className="stat-sub">LSTM</div>
        </div>
      </div>

      <div className="dashboard-body">
        {/* User grid */}
        <div className="user-grid-section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="pulse-indicator" />
              LIVE PATIENT FEED
            </h2>
            <span className="section-count">{users.length} ACTIVE</span>
          </div>

          {users.length === 0 ? (
            <div className="empty-state">
              <div className="empty-spinner" />
              <p>Connecting to live stream...</p>
            </div>
          ) : (
            <div className="user-grid">
              {users.map((record) => (
                <UserCard
                  key={record.user_id}
                  record={record}
                  prediction={predictions[record.user_id]}
                  onClick={() => setSelectedUser(record.user_id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Recent alerts sidebar */}
        <div className="alerts-panel">
          <div className="section-header">
            <h2 className="section-title">⚡ RECENT ALERTS</h2>
            <span className="section-count">{alerts.length}</span>
          </div>
          <div className="alerts-list">
            {alerts.length === 0 ? (
              <div className="no-alerts">
                <div className="no-alerts-icon">✓</div>
                <p>All vitals normal</p>
              </div>
            ) : (
              alerts.slice(0, 20).map((alert, i) => (
                <div key={i} className={`alert-item ${alert.severity?.toLowerCase()}`}>
                  <div className="alert-top">
                    <span className="alert-user">{alert.user_name || alert.user_id}</span>
                    <span className={`alert-sev ${alert.severity?.toLowerCase()}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <div className="alert-msg">{alert.message}</div>
                  <div className="alert-time">
                    {new Date(alert.timestamp || Date.now()).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* User detail modal */}
      {selectedUser && (
        <UserDetail
          userId={selectedUser}
          record={healthData[selectedUser]}
          prediction={predictions[selectedUser]}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </div>
  );
}
