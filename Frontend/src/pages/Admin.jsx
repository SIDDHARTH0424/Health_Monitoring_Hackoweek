import React, { useState, useEffect } from "react";
import { getAuditLogs, getAdminUsers, getAnomalyReport, getSimulationStatus, toggleSimulation, seedData } from "../utils/api";
import "./Admin.css";

const TABS = ["AUDIT LOGS", "USERS", "ANOMALY REPORT", "SIMULATION"];

export default function Admin() {
  const [tab, setTab] = useState(0);
  const [auditLogs, setAuditLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [anomalyReport, setAnomalyReport] = useState(null);
  const [simState, setSimState] = useState({ force_anomaly: false });
  const [simMsg, setSimMsg] = useState("");
  const [seeding, setSeeding] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadTab(tab);
  }, [tab]);

  // Load simulation status on mount
  useEffect(() => {
    getSimulationStatus().then(setSimState).catch(() => {});
  }, []);

  const loadTab = async (t) => {
    setLoading(true);
    setError("");
    try {
      if (t === 0) {
        const res = await getAuditLogs(100);
        setAuditLogs(res.logs || []);
      } else if (t === 1) {
        const res = await getAdminUsers();
        setUsers(res.users || []);
      } else if (t === 2) {
        const res = await getAnomalyReport();
        setAnomalyReport(res);
      } else if (t === 3) {
        const res = await getSimulationStatus();
        setSimState(res);
      }
    } catch (e) {
      setError(e.message || "Failed to load. Admin access required.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    setToggling(true);
    setSimMsg("");
    try {
      const res = await toggleSimulation();
      setSimState({ force_anomaly: res.force_anomaly });
      setSimMsg(res.message);
    } catch (e) {
      setSimMsg("Toggle failed: " + e.message);
    } finally {
      setToggling(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setSimMsg("");
    try {
      const res = await seedData();
      setSimMsg(`Seeded ${res.seeded} records · ${res.alerts_triggered} alerts triggered`);
    } catch (e) {
      setSimMsg("Seed failed: " + e.message);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <h1 className="page-title">⬔ ADMIN PANEL</h1>
        <p className="page-sub">Compliance · Audit logs · Role-based access control</p>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        {TABS.map((t, i) => (
          <button
            key={t}
            className={`admin-tab ${tab === i ? "active" : ""}`}
            onClick={() => setTab(i)}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <div className="admin-error">⚠ {error}</div>}

      {loading ? (
        <div className="admin-loading">
          <div className="empty-spinner" />
          <span>Loading...</span>
        </div>
      ) : (
        <>
          {/* Audit logs */}
          {tab === 0 && (
            <div className="admin-table">
              <div className="adt-header">
                <span>TIME</span>
                <span>ADMIN</span>
                <span>EVENT</span>
                <span>TARGET</span>
                <span>DETAILS</span>
              </div>
              {auditLogs.length === 0 ? (
                <div className="admin-empty">No audit events yet. Interact with admin features to generate logs.</div>
              ) : (
                auditLogs.map((log, i) => (
                  <div key={i} className="adt-row animate-up" style={{ animationDelay: `${i * 0.02}s` }}>
                    <span className="adt-time">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                    <span className="adt-admin">{log.admin_id}</span>
                    <span className="adt-event">{log.event}</span>
                    <span className="adt-target">{log.target_user}</span>
                    <span className="adt-details">{log.details}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Users */}
          {tab === 1 && (
            <div className="admin-table">
              <div className="adu-header">
                <span>NAME</span>
                <span>EMAIL</span>
                <span>USER ID</span>
                <span>ROLE</span>
              </div>
              {users.map((u, i) => (
                <div key={u.user_id} className="adu-row animate-up" style={{ animationDelay: `${i * 0.05}s` }}>
                  <span className="adu-name">{u.name}</span>
                  <span className="adu-email">{u.email}</span>
                  <span className="adu-id">{u.user_id}</span>
                  <span className={`adu-role ${u.role}`}>{u.role.toUpperCase()}</span>
                </div>
              ))}
            </div>
          )}

          {/* Anomaly report */}
          {tab === 2 && anomalyReport && (
            <div className="anomaly-report">
              {/* Stats */}
              <div className="ar-stats">
                <div className="ar-stat">
                  <div className="ar-count">{anomalyReport.stats?.total || 0}</div>
                  <div className="ar-label">TOTAL ALERTS</div>
                </div>
                <div className="ar-stat critical">
                  <div className="ar-count">{anomalyReport.stats?.critical || 0}</div>
                  <div className="ar-label">CRITICAL</div>
                </div>
                <div className="ar-stat warning">
                  <div className="ar-count">{anomalyReport.stats?.warning || 0}</div>
                  <div className="ar-label">WARNING</div>
                </div>
              </div>

              {/* By type */}
              {anomalyReport.stats?.by_type && (
                <div className="ar-by-type">
                  <div className="ar-subtitle">BY TYPE</div>
                  <div className="ar-type-grid">
                    {Object.entries(anomalyReport.stats.by_type).map(([type, count]) => (
                      <div key={type} className="ar-type-card">
                        <div className="ar-type-count">{count}</div>
                        <div className="ar-type-label">{type.replace(/_/g, " ")}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent critical alerts */}
              <div className="ar-subtitle">RECENT CRITICAL ALERTS</div>
              <div className="admin-table">
                <div className="adt-header">
                  <span>TIME</span><span>USER</span><span>TYPE</span><span>MESSAGE</span>
                </div>
                {(anomalyReport.recent_alerts || []).slice(0, 10).map((a, i) => (
                  <div key={i} className="adt-row critical">
                    <span className="adt-time">{new Date(a.timestamp).toLocaleTimeString()}</span>
                    <span className="adt-admin">{a.user_id}</span>
                    <span className="adt-event">{a.type}</span>
                    <span className="adt-details">{a.summary}</span>
                  </div>
                ))}
                {(!anomalyReport.recent_alerts?.length) && (
                  <div className="admin-empty">No critical alerts recorded yet.</div>
                )}
              </div>
            </div>
          )}

          {/* Simulation tab */}
          {tab === 3 && (
            <div className="sim-panel">
              <div className="sim-status-card">
                <div className="sim-status-label">GLOBAL ANOMALY SIMULATION</div>
                <div className={`sim-status-value ${simState.force_anomaly ? "on" : "off"}`}>
                  {simState.force_anomaly ? "ENABLED" : "DISABLED"}
                </div>
                <div className="sim-status-desc">
                  {simState.force_anomaly
                    ? "All users are currently generating forced anomaly readings every 3 seconds."
                    : "Normal 5% random anomaly injection is active."}
                </div>
              </div>

              <div className="sim-actions">
                <div className="sim-action-card">
                  <div className="sim-action-title">ANOMALY TOGGLE</div>
                  <div className="sim-action-desc">
                    Force all simulated users to generate critical anomaly readings continuously.
                    Useful for testing the alert pipeline end-to-end.
                  </div>
                  <button
                    className={`sim-btn ${simState.force_anomaly ? "red" : "cyan"}`}
                    onClick={handleToggle}
                    disabled={toggling}
                  >
                    {toggling ? <span className="spinner" /> : (simState.force_anomaly ? "DISABLE ANOMALIES" : "ENABLE ANOMALIES")}
                  </button>
                </div>

                <div className="sim-action-card">
                  <div className="sim-action-title">INSTANT DATA SEED</div>
                  <div className="sim-action-desc">
                    Immediately generate one fresh health record for every simulated user and
                    run them through the full alert pipeline.
                  </div>
                  <button
                    className="sim-btn amber"
                    onClick={handleSeed}
                    disabled={seeding}
                  >
                    {seeding ? <span className="spinner" /> : "SEED DATA NOW"}
                  </button>
                </div>
              </div>

              {simMsg && (
                <div className="sim-msg">{simMsg}</div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

