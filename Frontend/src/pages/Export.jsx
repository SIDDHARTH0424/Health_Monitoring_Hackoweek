import React, { useState } from "react";
import { useLiveData } from "../hooks/useLiveData";
import { exportCSV, exportPDF } from "../utils/api";
import "./Export.css";

export default function Export() {
  const { healthData } = useLiveData();
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState("");

  const users = Object.values(healthData);
  const anomalyCount = users.filter((u) => u.is_anomaly).length;

  const handleExport = async (format) => {
    if (users.length === 0) {
      setStatus("No data available yet. Wait for live stream to connect.");
      return;
    }
    setLoading(format);
    setStatus("");
    try {
      if (format === "csv") await exportCSV(users);
      else await exportPDF(users);
      setStatus(`✓ ${format.toUpperCase()} exported successfully`);
    } catch (e) {
      setStatus(`⚠ Export failed: ${e.message}. Make sure you are logged in.`);
    } finally {
      setLoading("");
    }
  };

  return (
    <div className="export-page">
      <div className="page-header">
        <h1 className="page-title">⬓ EXPORT</h1>
        <p className="page-sub">Decrypt on-the-fly · Anomaly highlights · Secure download</p>
      </div>

      {/* Data preview */}
      <div className="export-preview">
        <div className="ep-header">
          <div className="ep-title">CURRENT DATASET</div>
          <div className="ep-badges">
            <span className="ep-badge cyan">{users.length} RECORDS</span>
            {anomalyCount > 0 && (
              <span className="ep-badge red">{anomalyCount} ANOMALIES</span>
            )}
          </div>
        </div>

        <div className="ep-table">
          <div className="ep-row header">
            <span>USER</span><span>BPM</span><span>SPO₂</span>
            <span>ACTIVITY</span><span>SLEEP</span><span>ANOMALY</span>
          </div>
          {users.map((u) => (
            <div key={u.user_id} className={`ep-row ${u.is_anomaly ? "anomaly" : ""}`}>
              <span className="ep-name">{u.user_name}</span>
              <span>{u.vitals.bpm}</span>
              <span>{u.vitals.spo2}%</span>
              <span>{u.activity.activity_level}</span>
              <span>{u.sleep.sleep_stage}</span>
              <span className={u.is_anomaly ? "ep-yes" : "ep-no"}>
                {u.is_anomaly ? "⚡ YES" : "✓ no"}
              </span>
            </div>
          ))}
          {users.length === 0 && (
            <div className="ep-empty">Waiting for live data...</div>
          )}
        </div>
      </div>

      {/* Export actions */}
      <div className="export-actions">
        <div className="ea-card" onClick={() => handleExport("csv")}>
          <div className="ea-icon cyan">CSV</div>
          <div className="ea-body">
            <div className="ea-title">EXPORT AS CSV</div>
            <div className="ea-desc">
              Flat spreadsheet with all vitals, activity, sleep, and anomaly flags.
              Decrypted on-the-fly from AES-256 encrypted storage.
            </div>
          </div>
          <button
            className={`ea-btn cyan ${loading === "csv" ? "loading" : ""}`}
            disabled={!!loading}
          >
            {loading === "csv" ? <span className="spinner" /> : "↓ DOWNLOAD"}
          </button>
        </div>

        <div className="ea-card" onClick={() => handleExport("pdf")}>
          <div className="ea-icon purple">PDF</div>
          <div className="ea-body">
            <div className="ea-title">EXPORT AS PDF</div>
            <div className="ea-desc">
              Styled report with header, summary stats, and full data table.
              Anomaly rows highlighted in red for quick identification.
            </div>
          </div>
          <button
            className={`ea-btn purple ${loading === "pdf" ? "loading" : ""}`}
            disabled={!!loading}
          >
            {loading === "pdf" ? <span className="spinner" /> : "↓ DOWNLOAD"}
          </button>
        </div>
      </div>

      {status && (
        <div className={`export-status ${status.startsWith("✓") ? "success" : "error"}`}>
          {status}
        </div>
      )}

      {/* Info */}
      <div className="export-info">
        <div className="ei-item">
          <div className="ei-label">ENCRYPTION</div>
          <div className="ei-val">AES-256-GCM — decrypted only at export time</div>
        </div>
        <div className="ei-item">
          <div className="ei-label">AUDIT</div>
          <div className="ei-val">Every export is logged in the admin audit trail</div>
        </div>
        <div className="ei-item">
          <div className="ei-label">FORMAT</div>
          <div className="ei-val">CSV for analysis · PDF for clinical reports</div>
        </div>
      </div>
    </div>
  );
}
