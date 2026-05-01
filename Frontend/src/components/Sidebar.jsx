import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Sidebar.css";

const NAV_ITEMS = [
  { to: "/dashboard", icon: "⬡", label: "DASHBOARD" },
  { to: "/users", icon: "◈", label: "USERS" },
  { to: "/alerts", icon: "⚡", label: "ALERTS" },
  { to: "/analytics", icon: "◉", label: "ANALYTICS" },
  { to: "/export", icon: "⬓", label: "EXPORT" },
];

const ADMIN_ITEMS = [
  { to: "/admin", icon: "⬔", label: "ADMIN" },
];

export default function Sidebar({ connected, alertCount }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <div className="sidebar-ring" />
          <div className="sidebar-dot" />
        </div>
        <div>
          <div className="sidebar-brand">VITAL<span>SYNC</span></div>
          <div className="sidebar-version">v2.0.0</div>
        </div>
      </div>

      {/* Connection status */}
      <div className={`conn-status ${connected ? "connected" : "disconnected"}`}>
        <span className="conn-dot" />
        <span>{connected ? "LIVE STREAM" : "RECONNECTING"}</span>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">MONITOR</div>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {item.to === "/alerts" && alertCount > 0 && (
              <span className="nav-badge">{alertCount > 99 ? "99+" : alertCount}</span>
            )}
          </NavLink>
        ))}

        {user?.role === "admin" && (
          <>
            <div className="nav-section-label" style={{ marginTop: 20 }}>ADMIN</div>
            {ADMIN_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item admin-item ${isActive ? "active" : ""}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User info */}
      <div className="sidebar-user">
        <div className="user-avatar">
          {user?.name?.[0]?.toUpperCase() || "U"}
        </div>
        <div className="user-info">
          <div className="user-name">{user?.name || "User"}</div>
          <div className={`user-role ${user?.role}`}>{user?.role?.toUpperCase()}</div>
        </div>
        <button className="logout-btn" onClick={handleLogout} title="Logout">⏻</button>
      </div>
    </aside>
  );
}
