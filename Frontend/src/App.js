import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LiveDataProvider, useLiveData } from "./hooks/useLiveData";
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import Alerts from "./pages/Alerts";
import Analytics from "./pages/Analytics";
import Export from "./pages/Export";
import Admin from "./pages/Admin";
import "./App.css";

function ProtectedLayout() {
  const { user, loading } = useAuth();
  const { connected, alerts } = useLiveData();

  if (loading) return <div className="app-loading"><div className="app-spinner" /><span>INITIALIZING...</span></div>;
  if (!user) return <Navigate to="/login" replace />;

  const criticalCount = alerts.filter((a) => a.severity === "CRITICAL").length;

  return (
    <div className="app-shell">
      <Sidebar connected={connected} alertCount={criticalCount} />
      <main className="app-main">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/users" element={<Users />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/export" element={<Export />} />
          {user.role === "admin" && <Route path="/admin" element={<Admin />} />}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LiveDataProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/*" element={<ProtectedLayout />} />
          </Routes>
        </BrowserRouter>
      </LiveDataProvider>
    </AuthProvider>
  );
}
