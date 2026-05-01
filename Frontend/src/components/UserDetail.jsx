import React, { useState, useEffect, useRef } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { getUserHealth } from "../utils/api";
import "./UserDetail.css";

const MAX_POINTS = 30;

export default function UserDetail({ userId, record, prediction, onClose }) {
  const [history, setHistory] = useState([]);
  const intervalRef = useRef(null);

  // Build rolling history from live record
  useEffect(() => {
    if (!record) return;
    setHistory((prev) => {
      const point = {
        time: new Date(record.timestamp).toLocaleTimeString(),
        bpm: record.vitals.bpm,
        spo2: record.vitals.spo2,
        temp: record.vitals.temperature_c,
        risk: prediction?.confidence ? Math.round(prediction.confidence * 100) : 0,
      };
      const next = [...prev, point].slice(-MAX_POINTS);
      return next;
    });
  }, [record, prediction]);

  if (!record) return null;
  const { user_name, vitals, activity, sleep, is_anomaly, anomalies } = record;

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="chart-tooltip">
        <div className="ct-time">{label}</div>
        {payload.map((p) => (
          <div key={p.name} className="ct-row" style={{ color: p.color }}>
            <span>{p.name.toUpperCase()}</span>
            <span>{p.value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="modal-avatar">{user_name?.[0]}</div>
          <div className="modal-title-block">
            <h2 className="modal-title">{user_name}</h2>
            <div className="modal-sub">{userId} · LIVE MONITORING</div>
          </div>
          {is_anomaly && <div className="modal-anomaly-badge">⚡ ANOMALY DETECTED</div>}
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Vitals row */}
        <div className="modal-vitals">
          <div className="mv-item primary">
            <div className="mv-value">{vitals.bpm}</div>
            <div className="mv-label">BPM</div>
          </div>
          <div className="mv-item">
            <div className="mv-value">{vitals.spo2}%</div>
            <div className="mv-label">SpO₂</div>
          </div>
          <div className="mv-item">
            <div className="mv-value">{vitals.temperature_c}°</div>
            <div className="mv-label">TEMP C</div>
          </div>
          <div className="mv-item">
            <div className="mv-value">{activity.steps_per_minute}</div>
            <div className="mv-label">STEPS/MIN</div>
          </div>
          <div className="mv-item">
            <div className="mv-value">{activity.calories_burned}</div>
            <div className="mv-label">KCAL</div>
          </div>
          <div className="mv-item">
            <div className="mv-value">{sleep.sleep_quality_score}</div>
            <div className="mv-label">SLEEP SCORE</div>
          </div>
        </div>

        {/* Charts */}
        <div className="modal-charts">
          {/* BPM chart */}
          <div className="chart-block">
            <div className="chart-title">HEART RATE</div>
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={history}>
                <XAxis dataKey="time" hide />
                <YAxis domain={[40, 200]} hide />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={120} stroke="rgba(255,61,90,0.3)" strokeDasharray="3 3" />
                <ReferenceLine y={50} stroke="rgba(255,184,0,0.3)" strokeDasharray="3 3" />
                <Line
                  type="monotone"
                  dataKey="bpm"
                  stroke="var(--green)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* SpO2 chart */}
          <div className="chart-block">
            <div className="chart-title">BLOOD OXYGEN</div>
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={history}>
                <XAxis dataKey="time" hide />
                <YAxis domain={[85, 100]} hide />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={92} stroke="rgba(255,61,90,0.3)" strokeDasharray="3 3" />
                <Line
                  type="monotone"
                  dataKey="spo2"
                  stroke="var(--cyan)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* ML Risk chart */}
          <div className="chart-block">
            <div className="chart-title">ML RISK SCORE (%)</div>
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={history}>
                <XAxis dataKey="time" hide />
                <YAxis domain={[0, 100]} hide />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={50} stroke="rgba(255,184,0,0.3)" strokeDasharray="3 3" />
                <Line
                  type="monotone"
                  dataKey="risk"
                  stroke="var(--amber)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ML prediction details */}
        {prediction && (
          <div className="modal-prediction">
            <div className="mp-label">LSTM PREDICTION</div>
            <div className="mp-body">
              <div className="mp-item">
                <span>RISK LEVEL</span>
                <span className={`mp-val risk-${prediction.risk_level?.toLowerCase()}`}>
                  {prediction.risk_level}
                </span>
              </div>
              <div className="mp-item">
                <span>CONFIDENCE</span>
                <span>{(prediction.confidence * 100).toFixed(1)}%</span>
              </div>
              <div className="mp-item">
                <span>ANOMALY PREDICTED</span>
                <span className={prediction.predicted_anomaly ? "risk-high" : "risk-low"}>
                  {prediction.predicted_anomaly ? "YES" : "NO"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Anomaly details */}
        {anomalies?.length > 0 && (
          <div className="modal-anomalies">
            {anomalies.map((a, i) => (
              <div key={i} className="anomaly-tag">⚡ {a}</div>
            ))}
          </div>
        )}

        {/* Footer info */}
        <div className="modal-footer">
          <span>ACTIVITY: {activity.activity_level?.toUpperCase()}</span>
          <span>SLEEP: {sleep.sleep_stage?.toUpperCase()}</span>
          <span>LAST UPDATE: {new Date(record.timestamp).toLocaleTimeString()}</span>
        </div>
      </div>
    </div>
  );
}
