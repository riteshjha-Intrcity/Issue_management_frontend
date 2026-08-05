import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getGroups,
  getMembers,
  deleteGroup,
} from "../../services/groupService";
import { getIssues } from "../../services/issueService";

import CreateGroupDialog from "../groups/CreateGroupDialog";
import EditGroupDialog from "../groups/EditGroupDialog";
import DeleteGroupDialog from "../groups/DeleteGroupDialog";
import {
  IconUsers,
  IconTicket,
  IconPlus,
  IconSearch,
  IconEdit,
  IconTrash,
  IconArrowRight,
  IconBuildingCommunity,
} from "@tabler/icons-react";

const PRIORITY_ORDER = ["critical", "high", "medium", "low"];
const PRIORITY_LABELS = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

function Groups({ onSelectGroup }) {
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const [memberCounts, setMemberCounts] = useState({});
  const [issueCounts, setIssueCounts] = useState({});
  const [issueBreakdowns, setIssueBreakdowns] = useState({});

  const loadGroups = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getGroups();
      let data = [];
      if (Array.isArray(res.data)) {
        data = res.data;
      } else if (res.data && Array.isArray(res.data.items)) {
        data = res.data.items;
      } else if (res.data && Array.isArray(res.data.groups)) {
        data = res.data.groups;
      }

      setGroups(data);

      // Load counts for each group
      data.forEach((group) => {
        getMembers(group.id)
          .then((mRes) => {
            const list = Array.isArray(mRes.data) ? mRes.data : mRes.data?.members || [];
            setMemberCounts((prev) => ({ ...prev, [group.id]: list.length }));
          })
          .catch(() => {
            setMemberCounts((prev) => ({ ...prev, [group.id]: 0 }));
          });

        getIssues({ group_id: group.id, size: 100 })
          .then((iRes) => {
            const items = Array.isArray(iRes.data) ? iRes.data : iRes.data?.items || [];
            setIssueCounts((prev) => ({ ...prev, [group.id]: items.length }));

            const breakdown = { critical: 0, high: 0, medium: 0, low: 0 };
            items.forEach((item) => {
              const p = item.priority?.toLowerCase();
              if (breakdown[p] !== undefined) breakdown[p]++;
            });
            setIssueBreakdowns((prev) => ({ ...prev, [group.id]: breakdown }));
          })
          .catch(() => {
            setIssueCounts((prev) => ({ ...prev, [group.id]: 0 }));
          });
      });
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.detail || "Unable to load groups.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  function openGroupIssues(group) {
    if (onSelectGroup) {
      onSelectGroup(group.id);
    } else {
      navigate("/dashboard/group-issues", { state: { groupId: group.id } });
    }
  }

  function editGroup(group, e) {
    if (e) e.stopPropagation();
    setSelectedGroup(group);
    setShowEdit(true);
  }

  function confirmDelete(group, e) {
    if (e) e.stopPropagation();
    setSelectedGroup(group);
    setShowDelete(true);
  }

  async function handleDelete() {
    try {
      await deleteGroup(selectedGroup.id);
      setShowDelete(false);
      loadGroups();
    } catch (err) {
      alert(err?.response?.data?.detail || "Failed to delete group.");
    }
  }

  const filteredGroups = groups.filter((g) => {
    const q = search.toLowerCase();
    return (
      (g.name || "").toLowerCase().includes(q) ||
      (g.description || "").toLowerCase().includes(q)
    );
  });

  const totalMembersAll = Object.values(memberCounts).reduce((a, b) => a + b, 0);
  const totalIssuesAll = Object.values(issueCounts).reduce((a, b) => a + b, 0);

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "40px" }}>
      {/* Clean Header Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h2 style={{ margin: "0 0 4px 0", fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>
            Groups Directory
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            Select a group to view its tickets or manage members.
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          style={{
            background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
            color: "#ffffff",
            border: "none",
            padding: "10px 18px",
            borderRadius: "12px",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)",
          }}
        >
          <IconPlus size={18} strokeWidth={2.5} />
          Create New Group
        </button>
      </div>

      {/* Search Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          marginBottom: "24px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", minWidth: "280px", flex: 1 }}>
          <IconSearch
            size={16}
            style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            placeholder="Search groups by name or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "12px 14px 12px 40px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
              outline: "none",
              background: "#ffffff",
              boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
            }}
          />
        </div>
      </div>

      {error && (
        <div style={{ padding: "14px", borderRadius: "12px", background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: "14px", marginBottom: "20px" }}>
          {error}
        </div>
      )}

      {/* Groups Grid */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "#64748b", background: "#ffffff", borderRadius: "20px", border: "1px solid #e2e8f0" }}>
          Loading all groups...
        </div>
      ) : filteredGroups.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", background: "#ffffff", borderRadius: "20px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "16px", fontWeight: 700, color: "#1e293b", marginBottom: "6px" }}>No groups found</div>
          <div style={{ fontSize: "14px", color: "#64748b", marginBottom: "20px" }}>Try clearing your search query or create a new group.</div>
          <button
            onClick={() => setShowCreate(true)}
            style={{
              padding: "10px 18px",
              borderRadius: "10px",
              background: "#4f46e5",
              color: "#ffffff",
              border: "none",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Create Group
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "20px" }}>
          {filteredGroups.map((group) => {
            const mCount = memberCounts[group.id] ?? 0;
            const iCount = issueCounts[group.id] ?? 0;
            const bd = issueBreakdowns[group.id] || { critical: 0, high: 0, medium: 0, low: 0 };

            return (
              <div
                key={group.id}
                onClick={() => openGroupIssues(group)}
                style={{
                  background: "#ffffff",
                  borderRadius: "20px",
                  border: "1px solid #e2e8f0",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)",
                  transition: "all 0.2s ease-in-out",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 20px 25px -5px rgba(0, 0, 0, 0.1)";
                  e.currentTarget.style.borderColor = "#c7d2fe";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "0 4px 6px -1px rgba(0, 0, 0, 0.05)";
                  e.currentTarget.style.borderColor = "#e2e8f0";
                }}
              >
                <div>
                  {/* Top Bar inside Card */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#4f46e5", background: "#eef2ff", padding: "4px 10px", borderRadius: "999px", letterSpacing: "0.05em" }}>
                      GROUP #{group.id}
                    </span>

                    <div style={{ display: "flex", gap: "4px" }} onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => editGroup(group, e)}
                        title="Edit Group"
                        style={{ background: "#f1f5f9", border: "none", padding: "6px", borderRadius: "8px", cursor: "pointer", color: "#475569" }}
                      >
                        <IconEdit size={16} />
                      </button>
                      <button
                        onClick={(e) => confirmDelete(group, e)}
                        title="Delete Group"
                        style={{ background: "#fef2f2", border: "none", padding: "6px", borderRadius: "8px", cursor: "pointer", color: "#dc2626" }}
                      >
                        <IconTrash size={16} />
                      </button>
                    </div>
                  </div>

                  <h3 style={{ margin: "0 0 6px 0", fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                    {group.name}
                  </h3>

                  <p style={{ margin: "0 0 20px 0", fontSize: "13px", color: "#64748b", lineHeight: "1.5", height: "40px", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                    {group.description || "No description provided for this group."}
                  </p>
                </div>

                <div>
                  {/* Key Metrics Chips */}
                  <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                    <div style={{ flex: 1, background: "#f8fafc", padding: "8px 12px", borderRadius: "12px", border: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: "8px" }}>
                      <IconUsers size={16} color="#4f46e5" />
                      <div>
                        <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>Members</div>
                        <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{mCount}</div>
                      </div>
                    </div>

                    <div style={{ flex: 1, background: "#f8fafc", padding: "8px 12px", borderRadius: "12px", border: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: "8px" }}>
                      <IconTicket size={16} color="#2563eb" />
                      <div>
                        <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>Tickets</div>
                        <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{iCount}</div>
                      </div>
                    </div>
                  </div>

                  {/* Priority Breakdown Bar */}
                  {iCount > 0 && (
                    <div style={{ display: "flex", gap: "6px", marginBottom: "16px" }}>
                      {PRIORITY_ORDER.map((p) => {
                        const count = bd[p] || 0;
                        if (count === 0) return null;
                        const colors = {
                          critical: { bg: "#fef2f2", text: "#b91c1c" },
                          high: { bg: "#fff7ed", text: "#c2410c" },
                          medium: { bg: "#fefce8", text: "#a16207" },
                          low: { bg: "#f0fdf4", text: "#15803d" },
                        };
                        return (
                          <span
                            key={p}
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              background: colors[p].bg,
                              color: colors[p].text,
                              padding: "3px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            {PRIORITY_LABELS[p]}: {count}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Primary Navigation Action */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openGroupIssues(group);
                    }}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: "12px",
                      background: "linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)",
                      color: "#ffffff",
                      border: "none",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)",
                    }}
                  >
                    View Group Issues <IconArrowRight size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateGroupDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSuccess={() => {
          setShowCreate(false);
          loadGroups();
        }}
      />

      <EditGroupDialog
        open={showEdit}
        group={selectedGroup}
        onClose={() => {
          setShowEdit(false);
          setSelectedGroup(null);
        }}
        onSuccess={() => {
          setShowEdit(false);
          setSelectedGroup(null);
          loadGroups();
        }}
      />

      <DeleteGroupDialog
        open={showDelete}
        group={selectedGroup}
        onClose={() => {
          setShowDelete(false);
          setSelectedGroup(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default Groups;