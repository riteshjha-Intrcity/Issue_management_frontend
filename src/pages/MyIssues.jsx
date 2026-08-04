import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, ChevronDown, Trash2, MoreVertical, Calendar } from "lucide-react";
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

const MOCK_INITIAL_ISSUES = [
  {
    id: 101,
    title: "Setup OAuth 2.0 & JWT Authentication Flow",
    description: "Implement user authentication with OAuth 2.0 provider integration and JWT token refresh middleware.",
    status: "in_progress",
    priority: "high",
    reporter_id: 1,
    assignee_id: 2,
    group_id: 1,
    estimated_hours: 16,
    due_date: "2026-07-28T00:00:00.000Z",
    created_at: "2026-07-27T10:00:00.000Z",
  },
  {
    id: 102,
    title: "Database Query Latency Bottleneck",
    description: "Critical latency issues observed when loading monthly analytical reports under heavy traffic loads.",
    status: "open",
    priority: "critical",
    reporter_id: 3,
    assignee_id: 1,
    group_id: 2,
    estimated_hours: 8,
    due_date: "2026-07-24T00:00:00.000Z",
    created_at: "2026-07-26T09:00:00.000Z",
  },
  {
    id: 103,
    title: "Fix Navigation Bar Responsive Alignment",
    description: "Mobile viewport header alignment issue on screens smaller than 768px wide.",
    status: "resolved",
    priority: "medium",
    reporter_id: 1,
    assignee_id: 4,
    group_id: 1,
    estimated_hours: 4,
    due_date: "2026-08-05T00:00:00.000Z",
    created_at: "2026-07-25T14:00:00.000Z",
  },
  {
    id: 104,
    title: "Update NPM Dependencies for Security Patch",
    description: "Routine maintenance upgrade for core npm dependencies to resolve vulnerability warnings.",
    status: "closed",
    priority: "low",
    reporter_id: 2,
    assignee_id: 1,
    group_id: 3,
    estimated_hours: 2,
    due_date: "2026-07-20T00:00:00.000Z",
    created_at: "2026-07-20T08:00:00.000Z",
  },
];

const GROUP_DIRECTORY = {
  1: { name: "Engineering", color: "#2563eb" },
  2: { name: "Platform", color: "#7c3aed" },
  3: { name: "Operations", color: "#0f766e" },
};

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
  if (!dueDateStr) return { label: "\u2014", color: "#94a3b8" };
  const targetDate = new Date(dueDateStr);
  if (isNaN(targetDate.getTime())) return { label: "\u2014", color: "#94a3b8" };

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
  const [viewMode, setViewMode] = useState("table"); // table = "List View", kanban = "Kanban View"

  const [openMenuId, setOpenMenuId] = useState(null);
  const [view, setView] = useState("list"); // "list" | "create"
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

  const applyLocalFilters = useCallback(
    (list) => {
      let filtered = list;
      if (search.trim()) {
        filtered = filtered.filter((i) => i.title.toLowerCase().includes(search.toLowerCase()));
      }
      if (statusFilter) filtered = filtered.filter((i) => String(i.status || "").toLowerCase() === statusFilter.toLowerCase());
      if (priorityFilter) filtered = filtered.filter((i) => String(i.priority || "").toLowerCase() === priorityFilter.toLowerCase());
      if (user?.id) {
        const field = activeTab === "assigned" ? "assignee_id" : "reporter_id";
        filtered = filtered.filter((i) => String(i[field]) === String(user.id));
      }
      return filtered;
    },
    [search, statusFilter, priorityFilter, activeTab, user]
  );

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
          const items = res.data?.items;
          if (items && items.length > 0) {
            setIssues(items);
            setTotal(res.data.total || items.length);
          } else {
            const filtered = applyLocalFilters(MOCK_INITIAL_ISSUES);
            setIssues(filtered);
            setTotal(filtered.length);
          }
        }
      } catch (err) {
        if (!ignore) {
          console.warn("Error fetching issues, using mock data:", err.message);
          const filtered = applyLocalFilters(MOCK_INITIAL_ISSUES);
          setIssues(filtered);
          setTotal(filtered.length);
          setError(err.response?.data?.detail || "Failed to load issues from server. Showing sample data.");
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
  }, [buildParams, applyLocalFilters]);

  const loadIssues = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getIssues(buildParams());
      const items = res.data?.items;
      if (items && items.length > 0) {
        setIssues(items);
        setTotal(res.data.total || items.length);
      } else {
        const filtered = applyLocalFilters(MOCK_INITIAL_ISSUES);
        setIssues(filtered);
        setTotal(filtered.length);
      }
    } catch (err) {
      console.warn("Error reloading issues:", err.message);
      const filtered = applyLocalFilters(MOCK_INITIAL_ISSUES);
      setIssues(filtered);
      setTotal(filtered.length);
      setError("Failed to reload issues. Showing sample data.");
    } finally {
      setLoading(false);
    }
  }, [buildParams, applyLocalFilters]);

  const tabOnlyIssues = useMemo(() => {
    if (!user?.id) return issues;
    const field = activeTab === "assigned" ? "assignee_id" : "reporter_id";
    return issues.filter((i) => String(i[field]) === String(user.id));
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
      todo: {
        title: "To Do",
        items: tabIssues.filter((i) => i.status === "open" || i.status === "reopened"),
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
        {/* MAIN COLUMN */}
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
            <div style={{ ...ui.card, padding: "60px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
              Loading issues...
            </div>
          ) : tabIssues.length === 0 ? (
            <div style={{ ...ui.card, padding: "60px 20px", textAlign: "center" }}>
              <h3 style={{ margin: 0, color: "#0f172a", fontSize: "16px", fontWeight: 600 }}>No issues found</h3>
              <p style={{ margin: "6px 0 16px", color: "#64748b", fontSize: "13px" }}>
                {activeTab === "assigned" ? "No issues are currently assigned to you." : "You haven't reported any issues yet."}
              </p>
              <button onClick={openCreateModal} style={ui.btnPrimary}>
                <Plus size={14} strokeWidth={2.5} />
                Create Issue
              </button>
            </div>
          ) : viewMode === "table" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {tabIssues.map((issue) => {
                const pConf = PRIORITY_CONFIG[issue.priority?.toLowerCase()] || { accent: "#cbd5e1" };
                return (
                  <div
                    key={issue.id}
                    onClick={() => navigate(`/dashboard/issues/${issue.id}`)}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow = "0 20px 45px rgba(15, 23, 42, 0.12)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "0 18px 45px rgba(15, 23, 42, 0.08)";
                    }}
                    style={{
                      ...ui.card,
                      borderLeft: `4px solid ${pConf.accent}`,
                      padding: "16px 18px",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "16px",
                      flexWrap: "wrap",
                      background: "linear-gradient(145deg, #ffffff 0%, #f8fbff 100%)",
                      transition: "transform 180ms ease, box-shadow 180ms ease",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>{issue.title}</h4>
                      <p style={{ margin: "4px 0 10px", fontSize: "12.5px", color: "#94a3b8" }}>
                        Created {getRelativeTime(issue.created_at)}
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <UserAvatar id={issue.reporter_id} lookup={memberLookup} />
                          <span style={{ fontSize: "13px", fontWeight: 500, color: "#334155" }}>
                            {memberLookup.getDisplayName(issue.reporter_id)}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <UserAvatar id={issue.assignee_id} lookup={memberLookup} />
                          <span style={{ fontSize: "13px", fontWeight: 500, color: "#334155" }}>
                            {issue.assignee_id ? memberLookup.getDisplayName(issue.assignee_id) : "Unassigned"}
                          </span>
                        </div>
                        <div style={{ fontSize: "12.5px", color: "#64748b" }}>
                          {issue.group_id || "Unassigned"}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                      <StatusPill status={issue.status} onChange={(newSt) => handleFastStatusChange(issue.id, newSt)} />
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <Calendar size={13} style={{ color: "#94a3b8" }} />
                        <DueDateBadge dueDate={issue.due_date} />
                      </div>
                      <div style={{ position: "relative" }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === issue.id ? null : issue.id); }}
                          style={{ border: "none", background: "transparent", cursor: "pointer", padding: "4px", display: "flex" }}
                        >
                          <MoreVertical size={16} style={{ color: "#94a3b8" }} />
                        </button>
                        {openMenuId === issue.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            style={{ position: "absolute", top: "110%", right: 0, background: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px", boxShadow: "0 8px 20px rgba(15,23,42,0.08)", zIndex: 1000, minWidth: "120px", padding: "4px" }}
                          >
                            <button onClick={(e) => handleDelete(issue.id, e)} style={{ width: "100%", textAlign: "left", border: "none", background: "transparent", padding: "6px 8px", fontSize: "12px", color: "#b91c1c", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", alignItems: "start" }}>
              {Object.keys(kanbanColumns).map((colKey) => {
                const col = kanbanColumns[colKey];
                return (
                  <div key={colKey} style={{ ...ui.card, background: "#f8fafc", padding: "14px", minHeight: "360px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", paddingBottom: "8px", borderBottom: "1px solid #e5e7eb" }}>
                      <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{col.title}</span>
                      <span style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1px 8px", fontSize: "11px", fontWeight: 700, color: "#64748b" }}>
                        {col.items.length}
                      </span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {col.items.length === 0 ? (
                        <div style={{ padding: "20px 8px", textAlign: "center", fontSize: "12px", color: "#94a3b8", border: "1px dashed #e2e8f0", borderRadius: "6px" }}>
                          No issues
                        </div>
                      ) : (
                        col.items.map((item) => {
                          const pConf = PRIORITY_CONFIG[item.priority?.toLowerCase()] || { accent: "#cbd5e1" };
                          return (
                            <div
                              key={item.id}
                              onClick={() => navigate(`/dashboard/issues/${item.id}`)}
                              style={{ ...ui.card, borderLeft: `3px solid ${pConf.accent}`, padding: "10px 12px", cursor: "pointer" }}
                            >
                              <h4 style={{ margin: "0 0 8px", fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>{item.title}</h4>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <UserAvatar id={item.assignee_id} size={20} lookup={memberLookup} />
                                <DueDateBadge dueDate={item.due_date} />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* PAGINATION */}
          <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <span style={{ fontSize: "13px", color: "#64748b" }}>
              Showing <strong>{tabIssues.length}</strong> of <strong>{total}</strong> issues
            </span>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ ...ui.btnSecondary, opacity: page === 1 ? 0.5 : 1 }}>Previous</button>
              <span style={{ fontSize: "13px", fontWeight: 600, color: "#334155", padding: "0 4px" }}>Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ ...ui.btnSecondary, opacity: page >= totalPages ? 0.5 : 1 }}>Next</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default MyIssues;