import React, { useState, useEffect } from "react";
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from "recharts";
import { useLiveData } from "../hooks/useLiveData";
import { getMlStatus, trainModel } from "../utils/api";
import "./Analytics.css";

const COLORS = ["var(--cyan)", "var(--green)", "var(--amber)", "var(--red)", "var(--purple)"];

export default function Analytics() {
  const { healthData, predictions, mlEnabled } = useLiveData();
  const [bpmHistory, setBpmHistory] = useState([]);
  const [mlStatus, setMlStatus] = useState(null);
  const [training, setTraining] = useState(false);
  const [trainMsg, setTrainMsg] = useState("");

  const users = Object.values(healthData);
  const userIds = users.map((u) => u.user_id);

  // Append to rolling BPM history
  useEffect(() => {
    if (users.length === 0) return;
    const point = { time: new Date().toLocaleTimeString() };
    users.forEach((u) => { point[u.user_name] = u.vitals.bpm; });
    setBpmHistory((prev) => [...prev, point].slice(-40));
  }, [healthData]);

  // Load ML status
  useEffect(() => {
    getMlStatus().then(setMlStatus).catch(() => {});
  }, []);

  const handleTrain = async () => {
    setTraining(true);
    setTrainMsg("");
    try {
      const res = await trainModel();
      setTrainMsg(res.message || "Training started!");
    } catch (e) {
      setTrainMsg("Failed to start training.");
    } finally {
      setTraining(false);
    }
  };

  // Radar data: current vitals normalized
  const radarData = users.map((u) => ({
    user: u.user_name,
    BPM: Math.round((u.vitals.bpm / 200) * 100),
    SpO2: Math.round(u.vitals.spo2),
    Temp: Math.round(((u.vitals.temperature_c - 35) / 5) * 100),
    Sleep: u.sleep.sleep_quality_score || 0,
    Risk: predictions[u.user_id]
      ? Math.round(predictions[u.user_id].confidence * 100)
      : 0,
  }));

  // Bar chart: anomaly counts per user
  const anomalyBar = users.map((u) => ({
    name: u.user_name,
    anomalies: u.is_anomaly ? 1 : 0,
    risk: predictions[u.user_id]
      ? Math.round(predictions[u.user_id].confidence * 100)
      : 0,
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="chart-tooltip">
        <div className="ct-time">{label}</div>
        {payload.map((p) => (
          <div key={p.name} className="ct-row" style={{ color: p.color }}>
            <span>{p.name}</span>
            <span>{p.value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="analytics">
      <div className="page-header">
        <h1 className="page-title">◉ ANALYTICS</h1>
        <p className="page-sub">Live charts · ML predictions · Comparative vitals</p>
      </div>

      {/* ML Panel */}
      <div className="ml-panel">
        <div className="ml-panel-left">
          <div className="ml-title">LSTM ANOMALY ENGINE</div>
          <div className="ml-status-row">
            <div className={`ml-dot ${mlEnabled ? "on" : "off"}`} />
            <span>{mlEnabled ? "MODEL ACTIVE" : "MODEL NOT TRAINED"}</span>
          </div>
          {mlStatus && (
            <div className="ml-detail-row">
              <span>Users in memory: {mlStatus.users_with_history}</span>
            </div>
          )}
        </div>
        <div className="ml-panel-right">
          <button className="train-btn" onClick={handleTrain} disabled={training}>
            {training ? "TRAINING..." : "▶ TRAIN MODEL"}
          </button>
          {trainMsg && <div className="train-msg">{trainMsg}</div>}
        </div>

        {/* Per-user predictions */}
        <div className="ml-predictions-grid">
          {users.map((u) => {
            const p = predictions[u.user_id];
            if (!p || p.status === "disabled") return null;
            return (
              <div key={u.user_id} className={`ml-pred-card risk-bg-${p.risk_level?.toLowerCase()}`}>
                <div className="ml-pred-name">{u.user_name}</div>
                <div className={`ml-pred-risk risk-${p.risk_level?.toLowerCase()}`}>
                  {p.risk_level}
                </div>
                <div className="ml-pred-conf">{(p.confidence * 100).toFixed(0)}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts grid */}
      {users.length === 0 ? (
        <div className="chart-card wide" style={{ gridColumn: "span 2", display: "flex", alignItems: "center", justifyContent: "center", gap: 16, padding: 48, color: "var(--text-dark)", fontSize: 12, letterSpacing: "2px" }}>
          <div className="empty-spinner" />
          WAITING FOR LIVE DATA STREAM...
        </div>
      ) : (
        <div className="charts-grid">
          {/* Multi-user BPM over time */}
          <div className="chart-card wide">
            <div className="cc-header">
              <div className="cc-title">HEART RATE — ALL USERS</div>
              <div className="cc-sub">{bpmHistory.length} DATA POINTS</div>
            </div>
            {bpmHistory.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={bpmHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="time" tick={{ fontSize: 9 }} interval="preserveStartEnd" />
                  <YAxis domain={[40, 200]} tick={{ fontSize: 9 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 10, letterSpacing: "1px" }} />
                  {users.map((u, i) => (
                    <Line
                      key={u.user_id}
                      type="monotone"
                      dataKey={u.user_name}
                      stroke={COLORS[i % COLORS.length]}
                      strokeWidth={1.5}
                      dot={false}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-dark)", fontSize: 11 }}>
                Collecting data...
              </div>
            )}
          </div>

          {/* Risk vs Anomaly bar */}
          <div className="chart-card">
            <div className="cc-header">
              <div className="cc-title">ML RISK SCORE</div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={anomalyBar} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="risk" fill="var(--amber)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Radar chart — only render when users exist to avoid null axis crash */}
          <div className="chart-card">
            <div className="cc-header">
              <div className="cc-title">VITALS RADAR</div>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart data={[
                { metric: "BPM",   ...Object.fromEntries(users.map(u => [u.user_name, Math.round((u.vitals.bpm / 200) * 100)])) },
                { metric: "SPO2",  ...Object.fromEntries(users.map(u => [u.user_name, Math.round(u.vitals.spo2)])) },
                { metric: "TEMP",  ...Object.fromEntries(users.map(u => [u.user_name, Math.round(((u.vitals.temperature_c - 35) / 5) * 100)])) },
                { metric: "SLEEP", ...Object.fromEntries(users.map(u => [u.user_name, u.sleep.sleep_quality_score || 0])) },
                { metric: "RISK",  ...Object.fromEntries(users.map(u => [u.user_name, predictions[u.user_id] ? Math.round(predictions[u.user_id].confidence * 100) : 0])) },
              ]}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 9, fill: "var(--text-muted)" }} />
                {users.map((u, i) => (
                  <Radar
                    key={u.user_id}
                    name={u.user_name}
                    dataKey={u.user_name}
                    stroke={COLORS[i % COLORS.length]}
                    fill={COLORS[i % COLORS.length]}
                    fillOpacity={0.08}
                  />
                ))}
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

