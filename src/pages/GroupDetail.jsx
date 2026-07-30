import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getGroup,
  getMembers,
  addMember,
  removeMember,
  deleteGroup,
} from "../services/groupService";
import { getIssues } from "../services/issueService";
import { getUsers } from "../services/userService";

import EditGroupDialog from "../components/groups/EditGroupDialog";
import DeleteGroupDialog from "../components/groups/DeleteGroupDialog";

const th = {
  padding: "12px 16px",
  textAlign: "left",
  fontWeight: 600,
  color: "#374151",
  fontSize: 14,
};

const td = {
  padding: "12px 16px",
  color: "#374151",
  fontSize: 14,
};

// Actual IssuePriority enum values confirmed from a 422 response: the
// backend expects lowercase strings, not uppercase.
const PRIORITY_ORDER = ["critical", "high", "medium", "low"];
const PRIORITY_LABELS = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

function GroupDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [usersById, setUsersById] = useState({});

  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(true);
  const [error, setError] = useState("");

  const [issueStats, setIssueStats] = useState({ total: 0, byPriority: {} });
  const [issueStatsLoading, setIssueStatsLoading] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const [newUserId, setNewUserId] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [addError, setAddError] = useState("");

  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const loadGroup = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getGroup(id);
      setGroup(res.data);
    } catch (err) {
      console.error(err);
      setError("Unable to load this group.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadMembers = useCallback(async () => {
    try {
      setMembersLoading(true);
      const res = await getMembers(id);
      setMembers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setMembersLoading(false);
    }
  }, [id]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await getUsers();
      const map = {};
      (res.data || []).forEach((user) => {
        map[user.id] = user;
      });
      setUsersById(map);
    } catch (err) {
      console.error(err);
    }
  }, []);

  // Pulls just the `total` from each filtered query (size: 1 keeps the
  // payload tiny) rather than downloading every issue to count client-side.
  const loadIssueStats = useCallback(async () => {
    setIssueStatsLoading(true);
    try {
      const [totalRes, ...priorityResults] = await Promise.all([
        getIssues({ group_id: id, size: 1 }),
        ...PRIORITY_ORDER.map((p) =>
          getIssues({ group_id: id, priority: p, size: 1 })
        ),
      ]);

      const byPriority = {};
      PRIORITY_ORDER.forEach((p, idx) => {
        byPriority[p] = priorityResults[idx].data.total;
      });

      setIssueStats({ total: totalRes.data.total, byPriority });
    } catch (err) {
      console.error(err);
    } finally {
      setIssueStatsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadGroup();
    loadMembers();
    loadIssueStats();
    loadUsers();
  }, [loadGroup, loadMembers, loadIssueStats, loadUsers]);

  async function handleAddMember() {
    const userId = Number(newUserId);
    if (!newUserId.trim() || Number.isNaN(userId)) {
      setAddError("Enter a valid user ID.");
      return;
    }

    try {
      setAddingMember(true);
      setAddError("");
      await addMember(id, userId);
      setNewUserId("");
      loadMembers();
    } catch (err) {
      console.error(err);
      setAddError(
        err?.response?.data?.detail || "Unable to add member."
      );
    } finally {
      setAddingMember(false);
    }
  }

  async function handleRemoveMember(userId) {
    try {
      await removeMember(id, userId);
      setMembers((prev) => prev.filter((m) => m.user_id !== userId));
    } catch (err) {
      console.error(err);
      alert("Unable to remove member.");
    }
  }

  async function handleDeleteGroup() {
    await deleteGroup(id);
    setShowDelete(false);
    navigate("/dashboard/groups");
  }

  if (loading) {
    return <p>Loading group...</p>;
  }

  if (error || !group) {
    return (
      <div>
        <button
          onClick={() => navigate("/dashboard/groups")}
          style={{
            border: "none",
            background: "none",
            color: "#2563eb",
            cursor: "pointer",
            marginBottom: 16,
            padding: 0,
          }}
        >
          &larr; Back to Groups
        </button>
        <p style={{ color: "#dc2626" }}>{error || "Group not found."}</p>
      </div>
    );
  }

  function getMemberDisplay(userId) {
    const user = usersById[userId];
    if (!user) return { name: `User #${userId}`, initials: "U" };
    const name = user.name || user.full_name || user.username || `User #${userId}`;
    const initials = name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    return { name, initials };
  }

  return (
    <div>
      <button
        onClick={() => navigate("/dashboard/groups")}
        style={{
          border: "none",
          background: "none",
          color: "#2563eb",
          cursor: "pointer",
          marginBottom: 16,
          padding: 0,
          fontSize: 14,
        }}
      >
        &larr; Back to Groups
      </button>

      <div style={{ display: "grid", gap: "12px", marginBottom: "16px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>Total issues</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{issueStats.total}</div>
          </div>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#dc2626", textTransform: "uppercase", letterSpacing: "0.08em" }}>Critical</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{issueStats.byPriority?.critical || 0}</div>
          </div>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#0f766e", textTransform: "uppercase", letterSpacing: "0.08em" }}>Members</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{members.length}</div>
          </div>
        </div>

        <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>Priority mix</div>
          <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
            {PRIORITY_ORDER.map((priority) => (
              <div key={priority}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#475569", marginBottom: "4px" }}>
                  <span>{PRIORITY_LABELS[priority]}</span>
                  <strong>{issueStats.byPriority?.[priority] || 0}</strong>
                </div>
                <div style={{ height: "6px", borderRadius: "999px", background: "#e5e7eb", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.max(8, ((issueStats.byPriority?.[priority] || 0) / Math.max(issueStats.total || 1, 1)) * 100)}%`, background: "linear-gradient(90deg, #2563eb, #4f46e5)", borderRadius: "999px" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 12,
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: "0.85rem", color: "#6b7280", marginBottom: 4 }}>
            Dashboard / Group Management / {group.name}
          </div>
          <h2 style={{ margin: 0, color: "#1a56a3" }}>{group.name}</h2>
          <p style={{ marginTop: 6, color: "#6b7280" }}>
            {group.description || "No description provided."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={() => setShowEdit(true)}
            style={{
              border: "none",
              background: "#2563eb",
              color: "#fff",
              padding: "9px 16px",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Edit Group
          </button>
          <button
            onClick={() => setShowDelete(true)}
            style={{
              border: "none",
              background: "#dc2626",
              color: "#fff",
              padding: "9px 16px",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Delete Group
          </button>
        </div>
      </div>

      {/* Quick stats row: member count + total issues (hover for priority breakdown) */}
      <div style={{ display: "flex", gap: 28, marginBottom: 24, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600 }}>MEMBERS</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a" }}>
            {membersLoading ? "…" : members.length}
          </div>
        </div>

        <div
          style={{ position: "relative" }}
          onMouseEnter={() => setShowBreakdown(true)}
          onMouseLeave={() => setShowBreakdown(false)}
        >
          <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600 }}>TOTAL ISSUES</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a1a", cursor: "default" }}>
            {issueStatsLoading ? "…" : issueStats.total}
          </div>

          {showBreakdown && !issueStatsLoading && (
            <div
              style={{
                position: "absolute",
                top: "100%",
                left: 0,
                marginTop: 6,
                background: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                boxShadow: "0 10px 25px rgba(0,0,0,.15)",
                padding: "10px 14px",
                zIndex: 20,
                minWidth: 170,
              }}
            >
              {PRIORITY_ORDER.map((p) => (
                <div
                  key={p}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 20,
                    fontSize: 13,
                    padding: "3px 0",
                    color: "#374151",
                  }}
                >
                  <span>{PRIORITY_LABELS[p]}</span>
                  <strong>{issueStats.byPriority[p] ?? 0}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          background: "#fff",
          borderRadius: 8,
          overflow: "hidden",
          boxShadow: "0 2px 10px rgba(0,0,0,.08)",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid #e5e7eb",
            fontWeight: 700,
            color: "#1a1a1a",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>Members {members.length > 0 && `(${members.length})`}</span>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            padding: "14px 18px",
            borderBottom: "1px solid #e5e7eb",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <input
            value={newUserId}
            onChange={(e) => setNewUserId(e.target.value)}
            placeholder="User ID to add"
            style={{
              padding: 8,
              border: "1px solid #d1d5db",
              borderRadius: 6,
              width: 160,
            }}
          />
          <button
            onClick={handleAddMember}
            disabled={addingMember}
            style={{
              border: "none",
              background: "#2563eb",
              color: "#fff",
              padding: "8px 14px",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {addingMember ? "Adding..." : "+ Add Member"}
          </button>
          {addError && (
            <span style={{ color: "#dc2626", fontSize: 13 }}>{addError}</span>
          )}
        </div>

        {/* NOTE: this takes a raw numeric user ID since no users-lookup API
            was available for this page. Swap this input for a user
            search/select once you have a /users endpoint to query against. */}

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              <th style={th}>Member</th>
              <th style={th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {membersLoading && (
              <tr>
                <td colSpan={2} style={{ padding: 24, textAlign: "center" }}>
                  Loading members...
                </td>
              </tr>
            )}
            {!membersLoading && members.length === 0 && (
              <tr>
                <td colSpan={2} style={{ padding: 24, textAlign: "center" }}>
                  No members yet.
                </td>
              </tr>
            )}
            {!membersLoading &&
              members.map((m) => {
                const memberInfo = getMemberDisplay(m.user_id);
                return (
                  <tr key={m.id} style={{ borderTop: "1px solid #eee" }}>
                    <td style={td}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: "50%",
                            background: "#dbeafe",
                            color: "#1d4ed8",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                          }}
                        >
                          {memberInfo.initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: "#111827" }}>{memberInfo.name}</div>
                          <div style={{ fontSize: 12, color: "#6b7280" }}>User #{m.user_id}</div>
                        </div>
                      </div>
                    </td>

                    <td style={td}>
                      <button
                        onClick={() => handleRemoveMember(m.user_id)}
                        style={{
                          border: "none",
                          background: "#dc2626",
                          color: "#fff",
                          padding: "6px 12px",
                          borderRadius: 4,
                          cursor: "pointer",
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <EditGroupDialog
        open={showEdit}
        group={group}
        onClose={() => setShowEdit(false)}
        onSuccess={() => {
          setShowEdit(false);
          loadGroup();
        }}
      />

      <DeleteGroupDialog
        open={showDelete}
        group={group}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDeleteGroup}
      />
    </div>
  );
}

export default GroupDetail;