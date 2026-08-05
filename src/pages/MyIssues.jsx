import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Trash2, MoreVertical } from "lucide-react";
import {
  getIssues,
  createIssue,
  updateIssue,
  deleteIssue,
} from "../services/issueService";
import { useAuth } from "../context/AuthContext";
import CreateIssuePage from "../components/issue-detail/CreateIssuePage";
import { uploadAttachment } from "../services/attachmentService";
import { ensureCrewUsersLoaded, createMemberLookup } from "../utils/memberLookup";

const STATUS_CONFIG = {
  open: { label: "Open", bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
  in_progress: { label: "In Progress", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
  resolved: { label: "Resolved", bg: "#eef2ff", color: "#4338ca", border: "#c7d2fe" },
  closed: { label: "Closed", bg: "#f8fafc", color: "#475569", border: "#e2e8f0" },
  reopened: { label: "Reopened", bg: "#fdf4ff", color: "#a21caf", border: "#f5d0fe" },
};

const PRIORITY_CONFIG = {
  critical: { label: "Critical", color: "#b91c1c", accent: "#ef4444" },
  high: { label: "High", color: "#c2410c", accent: "#ef4444" },
  medium: { label: "Medium", color: "#a16207", accent: "#f59e0b" },
  low: { label: "Low", color: "#15803d", accent: "#22c55e" },
};

const TABS = [
  { id: "assigned", label: "Assigned to Me" },
  { id: "reported", label: "Reported by Me" },
];

const ui = {
  card: {
    background: "rgba(255,255,255,0.95)",
    borderRadius: "18px",
    border: "1px solid rgba(148, 163, 184, 0.18)",
    boxShadow: "0 18px 45px rgba(15, 23, 42, 0.08)",
  },
  label: {
    fontSize: "11px",
    fontWeight: 600,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  input: {
    width: "100%",
    padding: "8px 10px",
    borderRadius: "6px",
    border: "1px solid #d1d5db",
    fontSize: "13px",
    outline: "none",
    fontFamily: "inherit",
    color: "#0f172a",
  },
  btnPrimary: {
    background: "linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)",
    color: "#ffffff",
    border: "none",
    padding: "9px 15px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: 700,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    boxShadow: "0 10px 20px rgba(37, 99, 235, 0.2)",
  },
  btnSecondary: {
    padding: "8px 14px",
    borderRadius: "999px",
    border: "1px solid rgba(148, 163, 184, 0.25)",
    background: "#ffffff",
    color: "#374151",
    fontWeight: 600,
    fontSize: "13px",
    cursor: "pointer",
  },
  btnDanger: {
    padding: "7px 12px",
    borderRadius: "6px",
    border: "1px solid #fecaca",
    background: "#fef2f2",
    fontSize: "12px",
    fontWeight: 600,
    color: "#b91c1c",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
  },
};

function getDueDateInfo(dueDateStr) {
  if (!dueDateStr) return { label: "—", color: "#94a3b8" };
  const targetDate = new Date(dueDateStr);
  if (isNaN(targetDate.getTime())) return { label: "—", color: "#94a3b8" };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `Overdue ${Math.abs(diffDays)}d`, color: "#b91c1c", days: diffDays };
  }
  if (diffDays === 0) {
    return { label: "Due today", color: "#b45309", days: diffDays };
  }
  if (diffDays === 1) {
    return { label: "Due tomorrow", color: "#b45309", days: diffDays };
  }
  if (diffDays <= 5) {
    return { label: `Due in ${diffDays} days`, color: "#b45309", days: diffDays };
  }
  return {
    label: targetDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    color: "#64748b",
    days: diffDays,
  };
}

function getRelativeTime(dateStr) {
  if (!dateStr) return "";
  const then = new Date(dateStr).getTime();
  if (isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function DueDateBadge({ dueDate }) {
  const info = getDueDateInfo(dueDate);
  return <span style={{ fontSize: "13px", fontWeight: 500, color: info.color }}>{info.label}</span>;
}

function StatusPill({ status, onChange }) {
  const config = STATUS_CONFIG[status?.toLowerCase()] || {
    label: status || "Unknown",
    bg: "#f8fafc",
    color: "#475569",
    border: "#e2e8f0",
  };

  return (
    <select
      value={status || "open"}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => {
        e.stopPropagation();
        onChange(e.target.value);
      }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "4px 10px",
        borderRadius: "999px",
        background: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
        fontWeight: 600,
        fontSize: "12px",
        cursor: "pointer",
        appearance: "none",
        WebkitAppearance: "none",
        MozAppearance: "none",
        minWidth: "120px",
      }}
    >
      {Object.entries(STATUS_CONFIG).map(([key, conf]) => (
        <option key={key} value={key} style={{ color: "#0f172a" }}>
          {conf.label}
        </option>
      ))}
    </select>
  );
}

function UserAvatar({ id, size = 24, lookup }) {
  const initials = lookup?.getInitials?.(id) || "?";
  const bg = id ? "#4f46e5" : "#94a3b8";
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: bg,
        color: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size <= 24 ? "10px" : "12px",
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );
}

function MyIssues() {
  const { user } = useAuth();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [memberLookup, setMemberLookup] = useState(() => createMemberLookup());
  const [crewUsers, setCrewUsers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(true);

  const [page, setPage] = useState(1);
  const [size] = useState(10);
  const [total, setTotal] = useState(0);

  const [activeTab, setActiveTab] = useState("assigned");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [viewMode, setViewMode] = useState("table");

  const [openMenuId, setOpenMenuId] = useState(null);
  const [view, setView] = useState("list");
  const navigate = useNavigate();

  const buildParams = useCallback(() => {
    const params = { page, size };
    if (search.trim()) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (priorityFilter) params.priority = priorityFilter;
    if (user?.id) {
      if (activeTab === "assigned") params.assignee_id = user.id;
      else params.reporter_id = user.id;
    }
    return params;
  }, [page, size, search, statusFilter, priorityFilter, activeTab, user]);

  const parseIssuesResponse = (res) => {
    if (!res?.data) return { items: [], total: 0 };
    if (Array.isArray(res.data)) {
      return { items: res.data, total: res.data.length };
    }
    const items = Array.isArray(res.data.items) ? res.data.items : (Array.isArray(res.data.data) ? res.data.data : []);
    const totalCount = res.data.total ?? items.length;
    return { items, total: totalCount };
  };

  useEffect(() => {
    let ignore = false;

    async function fetchMembers() {
      setLoadingMembers(true);
      try {
        const usersMap = await ensureCrewUsersLoaded();
        if (!ignore) {
          const list = Array.from(usersMap.values());
          const lookup = createMemberLookup();
          lookup.setMembers(list);
          setCrewUsers(list);
          setMemberLookup(lookup);
        }
      } catch {
        if (!ignore) {
          setCrewUsers([]);
          setMemberLookup(createMemberLookup());
        }
      } finally {
        if (!ignore) setLoadingMembers(false);
      }
    }

    async function fetchIssues() {
      try {
        setLoading(true);
        setError("");
        const res = await getIssues(buildParams());
        if (!ignore) {
          const { items, total: t } = parseIssuesResponse(res);
          setIssues(items);
          setTotal(t);
        }
      } catch (err) {
        if (!ignore) {
          console.warn("Error fetching issues:", err.message);
          setIssues([]);
          setTotal(0);
          setError(err.response?.data?.detail || "Failed to load issues from server.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    fetchMembers();
    fetchIssues();
    return () => {
      ignore = true;
    };
  }, [buildParams]);

  const loadIssues = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getIssues(buildParams());
      const { items, total: t } = parseIssuesResponse(res);
      setIssues(items);
      setTotal(t);
    } catch (err) {
      console.warn("Error reloading issues:", err.message);
      setIssues([]);
      setTotal(0);
      setError("Failed to reload issues.");
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  const tabOnlyIssues = useMemo(() => {
    if (!user?.id) return issues;
    const field = activeTab === "assigned" ? "assignee_id" : "reporter_id";
    return issues.filter((i) => !i[field] || String(i[field]) === String(user.id));
  }, [issues, activeTab, user]);

  const tabIssues = tabOnlyIssues;

  async function handleFastStatusChange(issueId, newStatus) {
    setIssues((prev) => prev.map((item) => (item.id === issueId ? { ...item, status: newStatus } : item)));
    try {
      await updateIssue(issueId, { status: newStatus });
    } catch (err) {
      console.warn("Error updating status:", err.message);
      loadIssues();
    }
  }

  const kanbanColumns = useMemo(() => {
    return {
      open: {
        title: "Open",
        items: tabIssues.filter((i) => (i.status || "open") === "open"),
      },
      in_progress: {
        title: "In Progress",
        items: tabIssues.filter((i) => i.status === "in_progress"),
      },
      resolved: {
        title: "Resolved",
        items: tabIssues.filter((i) => i.status === "resolved"),
      },
      closed: {
        title: "Closed",
        items: tabIssues.filter((i) => i.status === "closed"),
      },
    };
  }, [tabIssues]);

  function openCreateModal() {
    setView("create");
  }

  async function handleIssueCreated(newIssue, pendingFiles) {
    if (pendingFiles?.length && newIssue?.id) {
      for (const file of pendingFiles) {
        try {
          await uploadAttachment(newIssue.id, file, user?.id);
        } catch (err) {
          console.warn("Attachment upload failed:", err.message);
        }
      }
    }
    setView("list");
    loadIssues();
  }

  async function handleDelete(id, e) {
    if (e) e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this issue?")) return;

    try {
      await deleteIssue(id);
      loadIssues();
    } catch (err) {
      console.warn("Error deleting issue:", err.message);
      setIssues((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => Math.max(0, t - 1));
    }
    setOpenMenuId(null);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setPage(1);
  }

  const totalPages = Math.ceil(total / size) || 1;

  if (view === "create") {
    return (
      <CreateIssuePage
        user={user}
        users={crewUsers}
        memberLookup={memberLookup}
        usersLoading={loadingMembers}
        onCancel={() => setView("list")}
        onCreated={handleIssueCreated}
        createIssue={createIssue}
      />
    );
  }

  return (
    <div style={{ fontFamily: "inherit", paddingBottom: "24px" }} onClick={() => setOpenMenuId(null)}>
      <div style={{ marginBottom: "20px", display: "grid", gap: "16px" }}>
        <div
          style={{
            ...ui.card,
            padding: "22px 24px",
            background: "linear-gradient(135deg, #eff6ff 0%, #f8fbff 100%)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#4f46e5" }}>
              Company issue command center
            </div>
            <h1 style={{ margin: "6px 0 4px", fontSize: "28px", fontWeight: 800, color: "#0f172a" }}>My Issues</h1>
            <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
              Track ownership, resolve urgent work faster, and keep every task visible across the company.
            </p>
          </div>
          <button style={ui.btnPrimary} onClick={openCreateModal}>
            <Plus size={15} strokeWidth={2.5} />
            Create Issue
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* ASSIGNED / REPORTED TABS */}
          <div style={{ display: "flex", gap: "4px", borderBottom: "1px solid #e5e7eb", marginBottom: "16px" }}>
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                  }}
                  style={{
                    border: "none",
                    background: "transparent",
                    padding: "10px 4px",
                    marginRight: "20px",
                    fontSize: "14px",
                    fontWeight: 600,
                    color: active ? "#111827" : "#6b7280",
                    borderBottom: active ? "2px solid #2563eb" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* LIST / KANBAN VIEW TABS */}
          <div style={{ display: "flex", gap: "4px", marginBottom: "16px" }}>
            {[
              { key: "table", label: "List View" },
              { key: "kanban", label: "Kanban View" },
            ].map((v) => {
              const active = viewMode === v.key;
              return (
                <button
                  key={v.key}
                  onClick={() => setViewMode(v.key)}
                  style={{
                    border: "none",
                    background: "transparent",
                    padding: "6px 4px",
                    marginRight: "20px",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: active ? "#2563eb" : "#94a3b8",
                    borderBottom: active ? "2px solid #2563eb" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                >
                  {v.label}
                </button>
              );
            })}
          </div>

          {/* FILTER BAR */}
          <div
            style={{
              ...ui.card,
              padding: "12px",
              marginBottom: "16px",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              alignItems: "center",
              background: "#ffffff",
            }}
          >
            <div style={{ position: "relative", minWidth: "200px", flex: 1 }}>
              <Search size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
              <input
                placeholder="Search issues..."
                value={search}
                onChange={(e) => { setPage(1); setSearch(e.target.value); }}
                style={{ ...ui.input, paddingLeft: "30px" }}
              />
            </div>
            <select value={statusFilter} onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }} style={{ ...ui.input, width: "auto", cursor: "pointer" }}>
              <option value="">All Status</option>
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <option key={key} value={key}>{config.label}</option>
              ))}
            </select>
            <select value={priorityFilter} onChange={(e) => { setPage(1); setPriorityFilter(e.target.value); }} style={{ ...ui.input, width: "auto", cursor: "pointer" }}>
              <option value="">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            {(search || statusFilter || priorityFilter) && (
              <button onClick={clearFilters} style={{ ...ui.btnSecondary, border: "none", background: "#f1f5f9" }}>
                Reset
              </button>
            )}
          </div>

          {error && (
            <div style={{ padding: "12px 16px", borderRadius: "8px", background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: "13px", fontWeight: 500, marginBottom: "16px" }}>
              {error}
            </div>
          )}

          {/* MAIN CONTENT */}
          {loading ? (
            <div style={{ ...ui.card, padding: "40px", textAlign: "center", color: "#64748b" }}>
              Loading issues...
            </div>
          ) : tabIssues.length === 0 ? (
            <div style={{ ...ui.card, padding: "48px 24px", textAlign: "center" }}>
              <div style={{ fontSize: "15px", fontWeight: 600, color: "#1e293b", marginBottom: "4px" }}>No issues found</div>
              <div style={{ fontSize: "13px", color: "#64748b", marginBottom: "16px" }}>
                There are no issues matching your current tab or filter selections.
              </div>
              <button style={ui.btnPrimary} onClick={openCreateModal}>
                <Plus size={15} /> Create your first issue
              </button>
            </div>
          ) : viewMode === "kanban" ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
              {Object.entries(kanbanColumns).map(([colKey, col]) => (
                <div
                  key={colKey}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "14px",
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      {col.title}
                    </span>
                    <span style={{ fontSize: "12px", background: "#e2e8f0", padding: "2px 8px", borderRadius: "999px", color: "#475569", fontWeight: 600 }}>
                      {col.items.length}
                    </span>
                  </div>

                  {col.items.map((item) => {
                    const pConfig = PRIORITY_CONFIG[item.priority?.toLowerCase()] || PRIORITY_CONFIG.medium;
                    return (
                      <div
                        key={item.id}
                        onClick={() => navigate(`/dashboard/issues/${item.id}`)}
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "12px",
                          cursor: "pointer",
                          boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>#{item.id}</span>
                          <span style={{ fontSize: "11px", fontWeight: 700, color: pConfig.color }}>{pConfig.label}</span>
                        </div>
                        <div style={{ fontSize: "14px", fontWeight: 600, color: "#0f172a" }}>{item.title}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                          <UserAvatar id={item.assignee_id} lookup={memberLookup} size={22} />
                          <DueDateBadge dueDate={item.due_date} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            /* TABLE VIEW */
            <div style={{ ...ui.card, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b", fontWeight: 600 }}>
                      <th style={{ padding: "12px 16px", width: "70px" }}>ID</th>
                      <th style={{ padding: "12px 16px" }}>TITLE</th>
                      <th style={{ padding: "12px 16px", width: "140px" }}>STATUS</th>
                      <th style={{ padding: "12px 16px", width: "110px" }}>PRIORITY</th>
                      <th style={{ padding: "12px 16px", width: "160px" }}>ASSIGNEE</th>
                      <th style={{ padding: "12px 16px", width: "120px" }}>DUE DATE</th>
                      <th style={{ padding: "12px 16px", width: "60px", textAlign: "right" }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabIssues.map((item) => {
                      const pConfig = PRIORITY_CONFIG[item.priority?.toLowerCase()] || PRIORITY_CONFIG.medium;
                      const assigneeName = memberLookup?.getDisplayName?.(item.assignee_id) || "Select";
                      return (
                        <tr
                          key={item.id}
                          onClick={() => navigate(`/dashboard/issues/${item.id}`)}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            cursor: "pointer",
                            transition: "background 0.15s",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                        >
                          <td style={{ padding: "12px 16px", fontWeight: 700, color: "#64748b" }}>#{item.id}</td>
                          <td style={{ padding: "12px 16px", fontWeight: 600, color: "#0f172a" }}>
                            {item.title}
                            {item.created_at && (
                              <span style={{ fontSize: "11px", color: "#94a3b8", marginLeft: "8px", fontWeight: 400 }}>
                                {getRelativeTime(item.created_at)}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            <StatusPill status={item.status} onChange={(newS) => handleFastStatusChange(item.id, newS)} />
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            <span style={{ fontSize: "12px", fontWeight: 700, color: pConfig.color }}>{pConfig.label}</span>
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <UserAvatar id={item.assignee_id} lookup={memberLookup} size={22} />
                              <span style={{ fontSize: "13px", color: "#334155" }}>{assigneeName}</span>
                            </div>
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            <DueDateBadge dueDate={item.due_date} />
                          </td>
                          <td style={{ padding: "12px 16px", textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                            <div style={{ position: "relative", display: "inline-block" }}>
                              <button
                                onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  padding: "4px",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  color: "#64748b",
                                }}
                              >
                                <MoreVertical size={16} />
                              </button>
                              {openMenuId === item.id && (
                                <div
                                  style={{
                                    position: "absolute",
                                    right: 0,
                                    top: "100%",
                                    background: "#ffffff",
                                    border: "1px solid #e2e8f0",
                                    borderRadius: "8px",
                                    boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                                    zIndex: 50,
                                    minWidth: "120px",
                                    padding: "4px 0",
                                  }}
                                >
                                  <button
                                    onClick={(e) => handleDelete(item.id, e)}
                                    style={{
                                      width: "100%",
                                      textAlign: "left",
                                      padding: "8px 12px",
                                      border: "none",
                                      background: "transparent",
                                      color: "#b91c1c",
                                      fontSize: "12px",
                                      fontWeight: 600,
                                      cursor: "pointer",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                    }}
                                  >
                                    <Trash2 size={13} /> Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              {totalPages > 1 && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderTop: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                    Showing page {page} of {totalPages} ({total} total)
                  </span>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      style={{ ...ui.btnSecondary, padding: "4px 10px", fontSize: "12px" }}
                    >
                      Previous
                    </button>
                    <button
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      style={{ ...ui.btnSecondary, padding: "4px 10px", fontSize: "12px" }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MyIssues;