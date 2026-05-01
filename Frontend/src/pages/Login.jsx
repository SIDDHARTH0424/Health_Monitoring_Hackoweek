import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

const DEMO_ACCOUNTS = [
  { label: "User — Alice", email: "alice@health.com", password: "alice123", role: "user" },
  { label: "Admin", email: "admin@health.com", password: "admin123", role: "admin" },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError("");
  };

  return (
    <div className="login-root">
      {/* Animated background grid */}
      <div className="login-grid" aria-hidden />

      {/* Scan line effect */}
      <div className="scan-line" aria-hidden />

      <div className="login-card animate-up">
        {/* Header */}
        <div className="login-header">
          <div className="login-logo">
            <div className="logo-pulse">
              <div className="logo-ring" />
              <div className="logo-dot" />
            </div>
          </div>
          <h1 className="login-title">VITAL<span>SYNC</span></h1>
          <p className="login-subtitle">Intelligent Health Monitor</p>
        </div>

        {/* Demo accounts */}
        <div className="demo-accounts">
          <span className="demo-label">QUICK ACCESS</span>
          <div className="demo-btns">
            {DEMO_ACCOUNTS.map((acc) => (
              <button key={acc.email} className="demo-btn" onClick={() => fillDemo(acc)}>
                <span className={`role-badge ${acc.role}`}>{acc.role}</span>
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="field-group">
            <label className="field-label">EMAIL</label>
            <input
              type="email"
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@health.com"
              required
              autoComplete="email"
            />
          </div>

          <div className="field-group">
            <label className="field-label">PASSWORD</label>
            <input
              type="password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          {error && <div className="login-error">⚠ {error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? (
              <span className="btn-loading">
                <span className="spinner" />
                AUTHENTICATING...
              </span>
            ) : (
              "INITIALIZE SESSION →"
            )}
          </button>
        </form>

        <p className="login-footer">AES-256 Encrypted · JWT Secured · RBAC Enforced</p>
      </div>
    </div>
  );
}
