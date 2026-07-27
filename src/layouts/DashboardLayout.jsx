import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useRef, useState } from "react";
import { getGroups } from "../services/groupService";
import CreateGroupDialog from "../components/groups/CreateGroupDialog";

function DashboardLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [showGroupMenu, setShowGroupMenu] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  const menuRef = useRef(null);

  useEffect(() => {
    loadGroups();
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setShowGroupMenu(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () =>
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
  }, []);

  async function loadGroups() {
    try {
      setLoadingGroups(true);

      const res = await getGroups();

      setGroups(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingGroups(false);
    }
  }

  const linkStyle = ({ isActive }) => ({
    padding: "0.7rem 1.1rem",
    textDecoration: "none",
    color: "#fff",
    background: isActive
      ? "#2f7ddb"
      : "transparent",
    fontWeight: 500,
    display: "block",
    borderRadius: "4px",
    transition: ".2s",
  });

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        fontFamily:
          "system-ui, sans-serif",
        background: "#f0f2f5",
      }}
    >
      {/* Sidebar */}

      <aside
        style={{
          width: 230,
          background: "#1a56a3",
          padding: "1.5rem .75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: ".5rem",
            marginBottom: "2rem",
            padding: "0 .5rem",
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              background: "#fff",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#1a56a3",
              fontWeight: 700,
            }}
          >
            IM
          </div>

          <h3
            style={{
              margin: 0,
              fontSize: "1.05rem",
              color: "#fff",
            }}
          >
            Issue Manager
          </h3>
        </div>

        <nav
          style={{
            display: "flex",
            flexDirection: "column",
            gap: ".2rem",
          }}
        >
          <NavLink
            to="/dashboard/my-issues"
            style={linkStyle}
          >
            My Issues
          </NavLink>

          <NavLink
            to="/dashboard/group-issues"
            style={linkStyle}
          >
            My Group Issues
          </NavLink>

          <NavLink
            to="/dashboard/admin-issues"
            style={linkStyle}
          >
            Admin Issues
          </NavLink>
        </nav>
      </aside>

      {/* Right Section */}

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}

        <header
          style={{
            height: 60,
            background: "#fff",
            borderBottom:
              "1px solid #e5e7eb",
            display: "flex",
            justifyContent:
              "space-between",
            alignItems: "center",
            padding: "0 2rem",
          }}
        >
          <span
            style={{
              fontWeight: 600,
              color: "#1a56a3",
              fontSize: 18,
            }}
          >
            Issue Management System
          </span>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <button
              onClick={() =>
                navigate(
                  "/dashboard/my-issues"
                )
              }
              style={{
                border: "none",
                background: "#2563eb",
                color: "#fff",
                padding:
                  "9px 16px",
                borderRadius: 6,
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              + Create Issue
            </button>

            {/* Group Management Menu Starts Here */}

            <div
              ref={menuRef}
              style={{
                position: "relative",
              }}
            >
              <button
                onClick={() =>
                  setShowGroupMenu(
                    !showGroupMenu
                  )
                }
                style={{
                  border:
                    "1px solid #d1d5db",
                  background: "#fff",
                  padding:
                    "9px 14px",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontWeight: 600,
                  color: "#374151",
                }}
              >
                Group Management ▼
              </button>
                            {showGroupMenu && (
                <div
                  style={{
                    position: "absolute",
                    top: "110%",
                    right: 0,
                    width: 280,
                    background: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: 8,
                    boxShadow: "0 10px 25px rgba(0,0,0,.15)",
                    zIndex: 1000,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      padding: "12px 16px",
                      borderBottom: "1px solid #e5e7eb",
                      fontWeight: 700,
                      color: "#1a56a3",
                    }}
                  >
                    Group Management
                  </div>

                  <button
                    onClick={() => {
                      setShowGroupMenu(false);
                      navigate("/dashboard/groups");
                    }}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "12px 16px",
                      border: "none",
                      background: "#fff",
                      cursor: "pointer",
                      fontWeight: 500,
                    }}
                  >
                    📋 View All Groups
                  </button>

                  <button
                    onClick={() => {
                      setShowGroupMenu(false);
                      setShowCreateGroup(true);
                    }}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "12px 16px",
                      border: "none",
                      background: "#fff",
                      cursor: "pointer",
                      fontWeight: 500,
                    }}
                  >
                    ➕ Create Group
                  </button>

                  <div
                    style={{
                      borderTop: "1px solid #e5e7eb",
                      padding: "10px 16px",
                      fontWeight: 600,
                      color: "#6b7280",
                      fontSize: 13,
                    }}
                  >
                    Your Groups
                  </div>

                  <div
                    style={{
                      maxHeight: 260,
                      overflowY: "auto",
                    }}
                  >
                    {loadingGroups ? (
                      <div
                        style={{
                          padding: 16,
                          color: "#6b7280",
                          textAlign: "center",
                        }}
                      >
                        Loading...
                      </div>
                    ) : groups.length === 0 ? (
                      <div
                        style={{
                          padding: 16,
                          color: "#9ca3af",
                          textAlign: "center",
                        }}
                      >
                        No Groups Found
                      </div>
                    ) : (
                      groups.map((group) => (
                        <button
                          key={group.id}
                          onClick={() => {
                            setShowGroupMenu(false);
                            navigate(
                              `/dashboard/groups/${group.id}`
                            );
                          }}
                          style={{
                            width: "100%",
                            border: "none",
                            background: "#fff",
                            padding: "12px 16px",
                            cursor: "pointer",
                            textAlign: "left",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "#f3f4f6";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background =
                              "#fff";
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                color: "#374151",
                              }}
                            >
                              {group.name}
                            </div>

                            {group.member_count != null && (
                              <div
                                style={{
                                  fontSize: 12,
                                  color: "#6b7280",
                                }}
                              >
                                {group.member_count} Members
                              </div>
                            )}
                          </div>

                          <span
                            style={{
                              color: "#9ca3af",
                            }}
                          >
                            ›
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User */}

            <div
              style={{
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
                {user?.name?.[0] || "?"}
              </div>

              <span
                style={{
                  fontWeight: 500,
                  color: "#374151",
                }}
              >
                {user?.name || "Loading..."}
              </span>
            </div>
          </div>
        </header>

        <main
          style={{
            flex: 1,
            padding: "2rem",
          }}
        >
          <Outlet />
        </main>
      </div>

      <CreateGroupDialog
        open={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
        onSuccess={() => {
          setShowCreateGroup(false);
          loadGroups();
        }}
      />
    </div>
  );
}

export default DashboardLayout;