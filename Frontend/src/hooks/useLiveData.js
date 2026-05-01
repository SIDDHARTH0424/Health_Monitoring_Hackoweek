import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { createWebSocket } from "../utils/api";

const LiveDataContext = createContext(null);

export function LiveDataProvider({ children }) {
  const [healthData, setHealthData] = useState({});      // user_id -> record
  const [predictions, setPredictions] = useState({});   // user_id -> prediction
  const [alerts, setAlerts] = useState([]);              // recent alert list
  const [connected, setConnected] = useState(false);
  const [mlEnabled, setMlEnabled] = useState(false);
  const wsRef = useRef(null);
  const alertsRef = useRef([]);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = createWebSocket((msg) => {
      if (msg.type === "HEALTH_UPDATE") {
        const map = {};
        (msg.data || []).forEach((r) => { map[r.user_id] = r; });
        setHealthData(map);
        setPredictions(msg.predictions || {});
        setMlEnabled(msg.ml_enabled || false);

        if (msg.new_alerts?.length) {
          alertsRef.current = [...msg.new_alerts, ...alertsRef.current].slice(0, 200);
          setAlerts([...alertsRef.current]);
        }
      }
    });

    ws.onopen = () => setConnected(true);
    ws.onclose = () => {
      setConnected(false);
      // Reconnect after 3s
      setTimeout(connect, 3000);
    };
    ws.onerror = () => ws.close();
    wsRef.current = ws;
  }, []);

  useEffect(() => {
    connect();
    return () => wsRef.current?.close();
  }, [connect]);

  return (
    <LiveDataContext.Provider value={{ healthData, predictions, alerts, connected, mlEnabled }}>
      {children}
    </LiveDataContext.Provider>
  );
}

export function useLiveData() {
  const context = useContext(LiveDataContext);
  if (!context) {
    throw new Error("useLiveData must be used within a LiveDataProvider");
  }
  return context;
}
