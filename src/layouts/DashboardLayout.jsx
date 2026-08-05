import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useRef, useState } from "react";

import {
  IconChecklist,
  IconUsersGroup,
  IconShieldLock,
  IconLogout,
  IconLogin,
} from "@tabler/icons-react";

function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const navItemStyle = ({ isActive }) => ({
    padding: "0.8rem 1rem",
    textDecoration: "none",
    color: isActive ? "#eff6ff" : "rgba(255,255,255,0.82)",
    background: isActive ? "rgba(255,255,255,0.18)" : "transparent",
    fontWeight: 600,
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
    gap: "0.6rem",
    borderRadius: "12px",
    transition: ".2s ease",
    boxShadow: isActive ? "inset 0 0 0 1px rgba(255,255,255,0.2)" : "none",
  });

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        fontFamily: "Inter, system-ui, sans-serif",
        background: "linear-gradient(135deg, #f5f8ff 0%, #eef4ff 100%)",
        color: "#0f172a",
      }}
    >
      {/* Sidebar — Original Royal Blue Gradient */}
      <aside
        style={{
          width: 280,
          background: "linear-gradient(160deg, #111827 0%, #1d4ed8 70%, #3b82f6 100%)",
          padding: "1.4rem 1rem",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: "16px 0 40px rgba(15, 23, 42, 0.15)",
          zIndex: 10,
        }}
      >
        <div>
          {/* Logo Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".75rem",
              marginBottom: "2rem",
              padding: "0 .5rem",
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                background: "rgba(255,255,255,0.95)",
                borderRadius: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#1d4ed8",
                fontWeight: 800,
                fontSize: "16px",
              }}
            >
              IM
            </div>
            <h3
              style={{
                margin: 0,
                fontSize: "1.05rem",
                color: "#fff",
                letterSpacing: "0.01em",
              }}
            >
              Issue Manager
            </h3>
          </div>

          {/* Navigation Links */}
          <nav style={{ display: "flex", flexDirection: "column", gap: ".35rem" }}>
            <NavLink to="/dashboard/my-issues" style={navItemStyle}>
              <IconChecklist size={18} />
              <span>My Issues</span>
            </NavLink>

            <NavLink to="/dashboard/group-issues" style={navItemStyle}>
              <IconUsersGroup size={18} />
              <span>My Group Issues</span>
            </NavLink>

            <NavLink to="/dashboard/admin-issues" style={navItemStyle}>
              <IconShieldLock size={18} />
              <span>Admin Issues</span>
            </NavLink>
          </nav>
        </div>

        {/* User Profile Card at Bottom */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.12)",
            borderRadius: "14px",
            padding: "12px 14px",
            border: "1px solid rgba(255, 255, 255, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: "#ffffff",
                color: "#1d4ed8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "13px",
                flexShrink: 0,
              }}
            >
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#ffffff",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {user?.name || "User"}
              </div>
              <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.75)", textTransform: "capitalize" }}>
                {user?.role || "Member"}
              </div>
            </div>
          </div>

          {user ? (
            <button
              onClick={handleLogout}
              title="Sign Out"
              style={{
                background: "transparent",
                border: "none",
                color: "#fecaca",
                cursor: "pointer",
                padding: "6px",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <IconLogout size={18} />
            </button>
          ) : (
            <button
              onClick={() => navigate("/login")}
              title="Sign In"
              style={{
                background: "transparent",
                border: "none",
                color: "#ffffff",
                cursor: "pointer",
                padding: "6px",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <IconLogin size={18} />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Header Bar */}
        <header
          style={{
            height: 72,
            background: "rgba(255,255,255,0.9)",
            backdropFilter: "blur(16px)",
            borderBottom: "1px solid rgba(148, 163, 184, 0.22)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "0 2rem",
            boxShadow: "0 8px 25px rgba(15, 23, 42, 0.04)",
          }}
        >
          <span
            style={{
              fontWeight: 700,
              color: "#1e3a8a",
              fontSize: 18,
            }}
          >
            Issue Management System
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* Quick User Profile */}
            <div ref={userMenuRef} style={{ position: "relative" }}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: ".75rem",
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    background: "#1a56a3",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                  }}
                >
                  {user?.name?.[0]?.toUpperCase() || "U"}
                </div>
                <span style={{ fontWeight: 500, color: "#374151" }}>{user?.name || "User"}</span>
              </button>

              {showUserMenu && (
                <div
                  style={{
                    position: "absolute",
                    top: "115%",
                    right: 0,
                    width: 200,
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    boxShadow: "0 15px 35px rgba(0,0,0,0.12)",
                    zIndex: 1000,
                    overflow: "hidden",
                    padding: "6px 0",
                  }}
                >
                  <div style={{ padding: "8px 14px", borderBottom: "1px solid #f1f5f9" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{user?.name || "User"}</div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>{user?.email || "user@intrcity.com"}</div>
                  </div>
                  {user ? (
                    <button
                      onClick={handleLogout}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "10px 14px",
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#dc2626",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <IconLogout size={16} /> Sign Out
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate("/login")}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "10px 14px",
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#2563eb",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <IconLogin size={16} /> Sign In
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main style={{ flex: 1, padding: "2rem", overflowY: "auto" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;