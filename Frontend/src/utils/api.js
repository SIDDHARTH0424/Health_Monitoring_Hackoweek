const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";
const WS_URL = process.env.REACT_APP_WS_URL || "ws://localhost:8000";

// ── Token management ──────────────────────────────────────────────────────────
export const getToken = () => localStorage.getItem("health_token");
export const setToken = (t) => localStorage.setItem("health_token", t);
export const clearToken = () => localStorage.removeItem("health_token");

const authHeaders = () => ({
  "Content-Type": "application/json",
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
});

async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: authHeaders(),
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export async function login(email, password) {
  const form = new URLSearchParams({ username: email, password });
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  if (!res.ok) throw new Error("Invalid credentials");
  const data = await res.json();
  setToken(data.access_token);
  return data;
}

export async function getMe() {
  return apiFetch("/auth/me");
}

export function logout() {
  clearToken();
}

// ── Health data ───────────────────────────────────────────────────────────────
export async function getUsers() {
  return apiFetch("/users");
}

export async function getUserHealth(userId) {
  return apiFetch(`/health/${userId}`);
}

export async function getAllAlerts(limit = 50) {
  return apiFetch(`/alerts/all?limit=${limit}`);
}

export async function getAlertStats() {
  return apiFetch("/alerts/stats");
}

// ── ML ────────────────────────────────────────────────────────────────────────
export async function getMlStatus() {
  return apiFetch("/ml/status");
}

export async function trainModel() {
  return apiFetch("/ml/train", { method: "POST" });
}

// ── Export ────────────────────────────────────────────────────────────────────
export async function exportCSV(records) {
  const res = await fetch(`${BASE_URL}/export/csv`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ records }),
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "health_export.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportPDF(records) {
  const res = await fetch(`${BASE_URL}/export/pdf`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ records }),
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "health_report.pdf";
  a.click();
  URL.revokeObjectURL(url);
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export async function getAuditLogs(limit = 100) {
  return apiFetch(`/admin/audit-logs?limit=${limit}`);
}

export async function getAdminUsers() {
  return apiFetch("/admin/users");
}

export async function getAnomalyReport() {
  return apiFetch("/admin/anomaly-report");
}

// ── WebSocket ─────────────────────────────────────────────────────────────────
export function createWebSocket(onMessage, onError) {
  const ws = new WebSocket(`${WS_URL}/ws/live`);
  ws.onmessage = (e) => {
    try { onMessage(JSON.parse(e.data)); } catch {}
  };
  ws.onerror = onError || console.error;
  ws.onclose = () => console.log("WS closed");
  return ws;
}

// ── Admin Simulation ──────────────────────────────────────────────────────────
export async function getSimulationStatus() {
  return apiFetch("/admin/simulate/status");
}

export async function toggleSimulation() {
  return apiFetch("/admin/simulate/toggle", { method: "POST" });
}

export async function seedData() {
  return apiFetch("/admin/seed", { method: "POST" });
}
