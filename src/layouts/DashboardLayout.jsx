import { Outlet, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function DashboardLayout() {
  const { user } = useAuth();

  const linkStyle = ({ isActive }) => ({
    padding: "0.7rem 1.1rem",
    textDecoration: "none",
    color: "#fff",
    background: isActive ? "#2f7ddb" : "transparent",
    fontWeight: 500,
    display: "block",
    borderRadius: "4px",
  });

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "system-ui, sans-serif", background: "#f0f2f5" }}>
      <aside style={{ width: "230px", background: "#1a56a3", padding: "1.5rem 0.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "2rem", padding: "0 0.5rem" }}>
          <div style={{ width: "32px", height: "32px", background: "#fff", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", color: "#1a56a3", fontWeight: 700 }}>
            IM
          </div>
          <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#fff" }}>Issue Manager</h3>
        </div>
        <nav style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
          <NavLink to="/dashboard/my-issues" style={linkStyle}>My Issues</NavLink>
          <NavLink to="/dashboard/group-issues" style={linkStyle}>My Group Issues</NavLink>
          <NavLink to="/dashboard/admin-issues" style={linkStyle}>Admin Issues</NavLink>
        </nav>
      </aside>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <header style={{
          height: "60px", background: "#fff", borderBottom: "1px solid #e5e7eb",
          display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2rem",
        }}>
          <span style={{ fontWeight: 600, color: "#1a56a3" }}>Issue Management System</span>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{ width: "34px", height: "34px", borderRadius: "50%", background: "#1a56a3", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600 }}>
              {user?.name?.[0] || "?"}
            </div>
            <span style={{ fontWeight: 500, color: "#374151" }}>{user?.name || "Loading..."}</span>
          </div>
        </header>

        <main style={{ flex: 1, padding: "2rem" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;