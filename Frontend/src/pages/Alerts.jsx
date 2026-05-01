import React, { useState } from "react";
import { useLiveData } from "../hooks/useLiveData";
import "./Alerts.css";

const SEVERITY_ORDER = { CRITICAL: 0, WARNING: 1 };

export default function Alerts() {
  const { alerts, healthData } = useLiveData();
  const [filter, setFilter] = useState("ALL");

  const filtered = alerts.filter((a) =>
    filter === "ALL" ? true : a.severity === filter
  );

  const critical = alerts.filter((a) => a.severity === "CRITICAL").length;
  const warning = alerts.filter((a) => a.severity === "WARNING").length;

  return (
    <div className="alerts-page">
      <div className="page-header">
        <h1 className="page-title">⚡ ALERTS</h1>
        <p className="page-sub">Real-time anomaly notifications · Rule-based + ML triggered</p>
      </div>

      {/* Summary */}
      <div className="alert-summary">
        <div className="as-card critical">
          <div className="as-count">{critical}</div>
          <div className="as-label">CRITICAL</div>
        </div>
        <div className="as-card warning">
          <div className="as-count">{warning}</div>
          <div className="as-label">WARNING</div>
        </div>
        <div className="as-card total">
          <div className="as-count">{alerts.length}</div>
          <div className="as-label">TOTAL</div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="alert-filters">
        {["ALL", "CRITICAL", "WARNING"].map((f) => (
          <button
            key={f}
            className={`filter-tab ${filter === f ? "active" : ""} ${f.toLowerCase()}`}
            onClick={() => setFilter(f)}
          >
            {f}
            <span className="filter-count">
              {f === "ALL" ? alerts.length : alerts.filter((a) => a.severity === f).length}
            </span>
          </button>
        ))}
      </div>

      {/* Alert list */}
      <div className="alert-table">
        <div className="at-header">
          <span>TIME</span>
          <span>USER</span>
          <span>TYPE</span>
          <span>SEVERITY</span>
          <span>MESSAGE</span>
        </div>

        {filtered.length === 0 ? (
          <div className="at-empty">
            <div className="at-empty-icon">✓</div>
            <p>No alerts match the current filter</p>
          </div>
        ) : (
          filtered.slice(0, 100).map((alert, i) => (
            <div
              key={i}
              className={`at-row ${alert.severity?.toLowerCase()} animate-up`}
              style={{ animationDelay: `${i * 0.02}s` }}
            >
              <span className="at-time">
                {new Date(alert.timestamp || Date.now()).toLocaleTimeString()}
              </span>
              <span className="at-user">{alert.user_name || alert.user_id}</span>
              <span className="at-type">{alert.type}</span>
              <span className={`at-sev ${alert.severity?.toLowerCase()}`}>
                {alert.severity}
              </span>
              <span className="at-msg">{alert.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
