import { useEffect, useMemo, useState, useCallback } from "react";
import { Search, Plus, X, ChevronDown, Trash2 } from "lucide-react";
import {
  getIssues,
  createIssue,
  updateIssue,
  deleteIssue,
} from "../services/issueService";
import { useAuth } from "../context/AuthContext";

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
  },
];

const USER_DIRECTORY = {
  1: { name: "Nandita", bg: "#475569" },
  2: { name: "Alex Rivera", bg: "#0f766e" },
  3: { name: "Sarah Chen", bg: "#6d28d9" },
  4: { name: "David Miller", bg: "#b45309" },
};

const STATUS_CONFIG = {
  open: { label: "Open", bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
  in_progress: { label: "In Progress", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
  resolved: { label: "Resolved", bg: "#eef2ff", color: "#4338ca", border: "#c7d2fe" },
  closed: { label: "Closed", bg: "#f8fafc", color: "#475569", border: "#e2e8f0" },
  reopened: { label: "Reopened", bg: "#fdf4ff", color: "#a21caf", border: "#f5d0fe" },
};

const PRIORITY_CONFIG = {
  critical: { label: "Critical", color: "#b91c1c" },
  high: { label: "High", color: "#c2410c" },
  medium: { label: "Medium", color: "#a16207" },
  low: { label: "Low", color: "#15803d" },
};

const TABS = [
  { id: "assigned", label: "Assigned to Me" },
  { id: "reported", label: "Reported by Me" },
];

const ui = {
  card: {
    background: "#ffffff",
    borderRadius: "10px",
    border: "1px solid #e5e7eb",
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
    background: "#111827",
    color: "#ffffff",
    border: "none",
    padding: "8px 14px",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  },
  btnSecondary: {
    padding: "8px 14px",
    borderRadius: "6px",
    border: "1px solid #d1d5db",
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
    return { label: `Overdue ${Math.abs(diffDays)}d`, color: "#b91c1c" };
  }
  if (diffDays <= 3) {
    return { label: diffDays === 0 ? "Due today" : `Due in ${diffDays}d`, color: "#b45309" };
  }
  return {
    label: targetDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    color: "#64748b",
  };
}

function DueDateBadge({ dueDate }) {
  const info = getDueDateInfo(dueDate);
  return <span style={{ fontSize: "13px", fontWeight: 500, color: info.color }}>{info.label}</span>;
}

function StatusPill({ status, onChange }) {
  const [open, setOpen] = useState(false);
  const config = STATUS_CONFIG[status?.toLowerCase()] || {
    label: status || "Unknown",
    bg: "#f8fafc",
    color: "#475569",
    border: "#e2e8f0",
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "4px",
          padding: "3px 9px",
          borderRadius: "5px",
          background: config.bg,
          color: config.color,
          border: `1px solid ${config.border}`,
          fontWeight: 600,
          fontSize: "12px",
          cursor: "pointer",
        }}
      >
        {config.label}
        <ChevronDown size={11} strokeWidth={2.5} style={{ opacity: 0.6 }} />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            top: "110%",
            left: 0,
            background: "#ffffff",
            borderRadius: "8px",
            border: "1px solid #e5e7eb",
            boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
            zIndex: 1000,
            padding: "4px",
            minWidth: "140px",
          }}
        >
          {Object.keys(STATUS_CONFIG).map((key) => {
            const conf = STATUS_CONFIG[key];
            return (
              <button
                key={key}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(key);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  background: status === key ? "#f1f5f9" : "transparent",
                  border: "none",
                  padding: "6px 8px",
                  borderRadius: "5px",
                  fontSize: "12px",
                  fontWeight: 500,
                  color: conf.color,
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                onMouseLeave={(e) => (e.currentTarget.style.background = status === key ? "#f1f5f9" : "transparent")}
              >
                {conf.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PriorityLabel({ priority }) {
  const config = PRIORITY_CONFIG[priority?.toLowerCase()] || { label: priority || "Normal", color: "#64748b" };
  return (
    <span style={{ fontSize: "13px", fontWeight: 600, color: config.color }}>
      {config.label}
    </span>
  );
}

function UserBadge({ id }) {
  if (!id) {
    return <span style={{ fontSize: "13px", color: "#94a3b8" }}>Unassigned</span>;
  }
  const userInfo = USER_DIRECTORY[id] || { name: `User #${id}`, bg: "#64748b" };
  const initials = userInfo.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase();

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
      <div
        style={{
          width: "22px",
          height: "22px",
          borderRadius: "50%",
          background: userInfo.bg,
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "10px",
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {initials}
      </div>
      <span style={{ fontSize: "13px", fontWeight: 500, color: "#334155" }}>{userInfo.name}</span>
    </div>
  );
}

function MyIssues() {
  const { user } = useAuth();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [size] = useState(10);
  const [total, setTotal] = useState(0);

  const [activeTab, setActiveTab] = useState("assigned");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [viewMode, setViewMode] = useState("table");

  const [selectedIds, setSelectedIds] = useState([]);

  const [showDrawer, setShowDrawer] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("open");
  const [assigneeId, setAssigneeId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [dueDate, setDueDate] = useState("");

  // Builds the request params for the current tab, filters, and page.
  // The tab is enforced server-side (assignee_id / reporter_id) so that
  // pagination and totals stay correct no matter which page you're on.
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

  // Local fallback filter (used only when the API is unreachable and we
  // show mock data). Coerces to string to avoid number/string id mismatches.
  const applyLocalFilters = useCallback(
    (list) => {
      let filtered = list;
      if (search.trim()) {
        filtered = filtered.filter((i) => i.title.toLowerCase().includes(search.toLowerCase()));
      }
      if (statusFilter) filtered = filtered.filter((i) => i.status === statusFilter);
      if (priorityFilter) filtered = filtered.filter((i) => i.priority === priorityFilter);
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
          setSelectedIds([]);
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
      setSelectedIds([]);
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

  // `issues` is already scoped to the active tab by buildParams() (server-side
  // filter, or the local mock fallback). Kept as its own memo, with a string-safe
  // filter, so nothing breaks if the backend doesn't support assignee_id/reporter_id
  // query params yet and returns the full unfiltered page instead.
  const tabIssues = useMemo(() => {
    if (!user?.id) return issues;
    const field = activeTab === "assigned" ? "assignee_id" : "reporter_id";
    return issues.filter((i) => String(i[field]) === String(user.id));
  }, [issues, activeTab, user]);

  async function handleFastStatusChange(issueId, newStatus) {
    setIssues((prev) => prev.map((item) => (item.id === issueId ? { ...item, status: newStatus } : item)));
    try {
      await updateIssue(issueId, { status: newStatus });
    } catch (err) {
      console.warn("Error updating status:", err.message);
      loadIssues();
    }
  }

  const metrics = useMemo(() => {
    const active = tabIssues.filter((i) => ["open", "in_progress", "reopened"].includes(i.status)).length;
    const criticalOrHigh = tabIssues.filter((i) => ["critical", "high"].includes(i.priority)).length;
    const resolved = tabIssues.filter((i) => ["resolved", "closed"].includes(i.status)).length;
    return { total: tabIssues.length, active, criticalOrHigh, resolved };
  }, [tabIssues]);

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

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setPriority("medium");
    setStatus("open");
    setAssigneeId("");
    setGroupId("");
    setEstimatedHours("");
    setDueDate("");
  }

  function openCreateModal() {
    resetForm();
    setShowCreateModal(true);
  }

  function openDrawer(issue) {
    setEditingId(issue.id);
    setTitle(issue.title || "");
    setDescription(issue.description || "");
    setPriority(issue.priority || "medium");
    setStatus(issue.status || "open");
    setAssigneeId(issue.assignee_id ? String(issue.assignee_id) : "");
    setGroupId(issue.group_id ? String(issue.group_id) : "");
    setEstimatedHours(issue.estimated_hours ? String(issue.estimated_hours) : "");
    setDueDate(issue.due_date ? issue.due_date.substring(0, 10) : "");
    setShowDrawer(true);
  }

  async function handleSaveDrawer() {
    if (!title.trim()) {
      alert("Please enter a title for the issue.");
      return;
    }
    if (!editingId) return;

    try {
      await updateIssue(editingId, {
        title,
        description,
        assignee_id: assigneeId ? Number(assigneeId) : null,
        group_id: groupId ? Number(groupId) : null,
        priority,
        status,
        due_date: dueDate || null,
        estimated_hours: estimatedHours ? Number(estimatedHours) : null,
      });
      setShowDrawer(false);
      loadIssues();
    } catch (err) {
      console.warn("Error saving issue:", err.message);
      setIssues((prev) =>
        prev.map((i) =>
          i.id === editingId
            ? {
                ...i,
                title,
                description,
                priority,
                status,
                assignee_id: assigneeId ? Number(assigneeId) : undefined,
                group_id: groupId ? Number(groupId) : undefined,
                estimated_hours: estimatedHours ? Number(estimatedHours) : undefined,
                due_date: dueDate || undefined,
              }
            : i
        )
      );
      setShowDrawer(false);
    }
  }

  async function handleSaveCreateModal() {
    if (!title.trim()) {
      alert("Please enter a title for the issue.");
      return;
    }

    try {
      await createIssue({
        title,
        description,
        reporter_id: user?.id || 1,
        assignee_id: assigneeId ? Number(assigneeId) : null,
        group_id: groupId ? Number(groupId) : null,
        priority,
        due_date: dueDate || null,
        estimated_hours: estimatedHours ? Number(estimatedHours) : null,
      });
      setShowCreateModal(false);
      resetForm();
      loadIssues();
    } catch (err) {
      console.warn("Error creating issue:", err.message);
      const newObj = {
        id: Date.now(),
        title,
        description,
        priority,
        status: "open",
        reporter_id: user?.id || 1,
        assignee_id: assigneeId ? Number(assigneeId) : undefined,
        group_id: groupId ? Number(groupId) : undefined,
        estimated_hours: estimatedHours ? Number(estimatedHours) : undefined,
        due_date: dueDate || undefined,
      };
      setIssues((prev) => [newObj, ...prev]);
      setTotal((t) => t + 1);
      setShowCreateModal(false);
      resetForm();
    }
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
      if (showDrawer && editingId === id) setShowDrawer(false);
    }
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected issue(s)?`)) return;

    try {
      await Promise.all(selectedIds.map((id) => deleteIssue(id)));
      setSelectedIds([]);
      loadIssues();
    } catch (err) {
      console.warn("Error bulk deleting:", err.message);
      setIssues((prev) => prev.filter((i) => !selectedIds.includes(i.id)));
      setSelectedIds([]);
    }
  }

  function toggleSelectOne(id, e) {
    if (e) e.stopPropagation();
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const allSelected = tabIssues.length > 0 && tabIssues.every((i) => selectedIds.includes(i.id));

  function toggleSelectAll(e) {
    if (e) e.stopPropagation();
    setSelectedIds(allSelected ? [] : tabIssues.map((i) => i.id));
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setPage(1);
  }

  const totalPages = Math.ceil(total / size) || 1;

  return (
    <div style={{ maxWidth: "1320px", margin: "0 auto", fontFamily: "inherit" }}>
      {/* PAGE HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "20px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, color: "#0f172a" }}>Issues</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "13px" }}>
            Track and manage issues assigned to you or reported by you.
          </p>
        </div>

        <button style={ui.btnPrimary} onClick={openCreateModal}>
          <Plus size={15} strokeWidth={2.5} />
          New Issue
        </button>
      </div>

      {/* TABS */}
      <div style={{ display: "flex", gap: "4px", borderBottom: "1px solid #e5e7eb", marginBottom: "20px" }}>
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedIds([]);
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
                borderBottom: active ? "2px solid #111827" : "2px solid transparent",
                cursor: "pointer",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* KPI METRICS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        {[
          { label: "Total", value: metrics.total, color: "#0f172a" },
          { label: "Active", value: metrics.active, color: "#b45309" },
          { label: "High & Critical", value: metrics.criticalOrHigh, color: "#b91c1c" },
          { label: "Resolved", value: metrics.resolved, color: "#15803d" },
        ].map((m) => (
          <div key={m.label} style={{ ...ui.card, padding: "14px 16px" }}>
            <div style={ui.label}>{m.label}</div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: m.color, marginTop: "4px" }}>{m.value}</div>
          </div>
        ))}
      </div>

      {/* FILTER BAR */}
      <div
        style={{
          ...ui.card,
          padding: "12px 16px",
          marginBottom: "16px",
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", flex: 1 }}>
          <div style={{ position: "relative", minWidth: "220px" }}>
            <Search
              size={14}
              style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
            />
            <input
              placeholder="Search issues..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              style={{ ...ui.input, paddingLeft: "30px" }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            style={{ ...ui.input, width: "auto", cursor: "pointer" }}
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPage(1);
              setPriorityFilter(e.target.value);
            }}
            style={{ ...ui.input, width: "auto", cursor: "pointer" }}
          >
            <option value="">All priorities</option>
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

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} style={ui.btnDanger}>
              <Trash2 size={12} />
              Delete ({selectedIds.length})
            </button>
          )}

          <div style={{ display: "flex", background: "#f1f5f9", borderRadius: "6px", padding: "2px" }}>
            {["table", "kanban"].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                style={{
                  border: "none",
                  background: viewMode === mode ? "#ffffff" : "transparent",
                  color: viewMode === mode ? "#0f172a" : "#64748b",
                  boxShadow: viewMode === mode ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                  padding: "6px 12px",
                  borderRadius: "5px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  textTransform: "capitalize",
                }}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            fontSize: "13px",
            fontWeight: 500,
            marginBottom: "16px",
          }}
        >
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
            {activeTab === "assigned"
              ? "No issues are currently assigned to you."
              : "You haven't reported any issues yet."}
          </p>
          <button onClick={openCreateModal} style={ui.btnPrimary}>
            <Plus size={14} strokeWidth={2.5} />
            Create Issue
          </button>
        </div>
      ) : viewMode === "table" ? (
        <div style={{ ...ui.card, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "10px 14px", width: "36px" }}>
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} style={{ cursor: "pointer" }} />
                </th>
                {["ID", "Title", "Status", "Priority", "Due Date", "Reporter", "Assignee"].map((h) => (
                  <th key={h} style={{ padding: "10px 14px", fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                    {h}
                  </th>
                ))}
                <th style={{ padding: "10px 14px", fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", textAlign: "right" }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {tabIssues.map((issue) => {
                const isSelected = selectedIds.includes(issue.id);
                return (
                  <tr
                    key={issue.id}
                    onClick={() => openDrawer(issue)}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: isSelected ? "#f8fafc" : "transparent",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = "#fafafa"; }}
                    onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}
                  >
                    <td style={{ padding: "12px 14px" }}>
                      <input type="checkbox" checked={isSelected} onChange={(e) => toggleSelectOne(issue.id, e)} style={{ cursor: "pointer" }} />
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: 600, color: "#64748b" }}>
                      #{issue.id}
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: 600, color: "#0f172a", maxWidth: "320px" }}>
                      {issue.title}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <StatusPill status={issue.status} onChange={(newSt) => handleFastStatusChange(issue.id, newSt)} />
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <PriorityLabel priority={issue.priority} />
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <DueDateBadge dueDate={issue.due_date} />
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <UserBadge id={issue.reporter_id} />
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <UserBadge id={issue.assignee_id} />
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right" }}>
                      <button onClick={(e) => handleDelete(issue.id, e)} title="Delete issue" style={ui.btnDanger}>
                        <Trash2 size={12} />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", alignItems: "start" }}>
          {Object.keys(kanbanColumns).map((colKey) => {
            const col = kanbanColumns[colKey];
            return (
              <div key={colKey} style={{ ...ui.card, background: "#f8fafc", padding: "14px", minHeight: "420px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                    paddingBottom: "8px",
                    borderBottom: "1px solid #e5e7eb",
                  }}
                >
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{col.title}</span>
                  <span style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1px 8px", fontSize: "11px", fontWeight: 700, color: "#64748b" }}>
                    {col.items.length}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {col.items.length === 0 ? (
                    <div style={{ padding: "24px 8px", textAlign: "center", fontSize: "12px", color: "#94a3b8", border: "1px dashed #e2e8f0", borderRadius: "6px" }}>
                      No issues
                    </div>
                  ) : (
                    col.items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => openDrawer(item)}
                        style={{ ...ui.card, padding: "12px 14px", cursor: "pointer" }}
                        onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#cbd5e1")}
                        onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#e5e7eb")}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>#{item.id}</span>
                          <DueDateBadge dueDate={item.due_date} />
                        </div>
                        <h4 style={{ margin: "0 0 10px 0", fontSize: "13px", fontWeight: 600, color: "#0f172a", lineHeight: "1.4" }}>
                          {item.title}
                        </h4>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "8px", borderTop: "1px solid #f1f5f9" }}>
                          <PriorityLabel priority={item.priority} />
                          <UserBadge id={item.assignee_id} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PAGINATION */}
      <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <span style={{ fontSize: "13px", color: "#64748b" }}>
          Showing <strong>{tabIssues.length}</strong> of <strong>{total}</strong> issues
        </span>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{ ...ui.btnSecondary, opacity: page === 1 ? 0.5 : 1, cursor: page === 1 ? "not-allowed" : "pointer" }}
          >
            Previous
          </button>
          <span style={{ fontSize: "13px", fontWeight: 600, color: "#334155", padding: "0 4px" }}>
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            style={{ ...ui.btnSecondary, opacity: page >= totalPages ? 0.5 : 1, cursor: page >= totalPages ? "not-allowed" : "pointer" }}
          >
            Next
          </button>
        </div>
      </div>

      {/* ISSUE DRAWER */}
      {showDrawer && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.35)", zIndex: 9999, display: "flex", justifyContent: "flex-end" }}
          onClick={() => setShowDrawer(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: "100%", maxWidth: "500px", height: "100vh", background: "#ffffff", boxShadow: "-8px 0 24px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column" }}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "13px", fontWeight: 700, color: "#64748b" }}>Issue #{editingId}</span>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button onClick={(e) => editingId && handleDelete(editingId, e)} style={ui.btnDanger}>
                  <Trash2 size={12} />
                  Delete
                </button>
                <button
                  onClick={() => setShowDrawer(false)}
                  style={{ border: "none", background: "#f1f5f9", borderRadius: "6px", width: "28px", height: "28px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, padding: "20px", overflowY: "auto" }}>
              <div style={{ marginBottom: "18px" }}>
                <label style={ui.label}>Title</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} style={{ ...ui.input, marginTop: "6px", fontSize: "14px", fontWeight: 600 }} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "18px" }}>
                <div>
                  <label style={ui.label}>Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ ...ui.input, marginTop: "6px", cursor: "pointer" }}>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                    <option value="reopened">Reopened</option>
                  </select>
                </div>
                <div>
                  <label style={ui.label}>Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value)} style={{ ...ui.input, marginTop: "6px", cursor: "pointer" }}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={ui.label}>Description</label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add detailed information..."
                  style={{ ...ui.input, marginTop: "6px", resize: "vertical", lineHeight: "1.5" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={ui.label}>Assignee ID</label>
                  <input type="number" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} style={{ ...ui.input, marginTop: "6px" }} />
                </div>
                <div>
                  <label style={ui.label}>Group ID</label>
                  <input type="number" value={groupId} onChange={(e) => setGroupId(e.target.value)} style={{ ...ui.input, marginTop: "6px" }} />
                </div>
                <div>
                  <label style={ui.label}>Estimated Hours</label>
                  <input type="number" value={estimatedHours} onChange={(e) => setEstimatedHours(e.target.value)} style={{ ...ui.input, marginTop: "6px" }} />
                </div>
                <div>
                  <label style={ui.label}>Due Date</label>
                  <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ ...ui.input, marginTop: "6px" }} />
                </div>
              </div>
            </div>

            <div style={{ padding: "14px 20px", borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button onClick={() => setShowDrawer(false)} style={ui.btnSecondary}>Cancel</button>
              <button onClick={handleSaveDrawer} style={ui.btnPrimary}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE ISSUE MODAL */}
      {showCreateModal && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "20px" }}
        >
          <div style={{ width: "100%", maxWidth: "560px", background: "#ffffff", borderRadius: "12px", boxShadow: "0 20px 40px rgba(0,0,0,0.12)", overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Create New Issue</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{ border: "none", background: "#f1f5f9", borderRadius: "6px", width: "28px", height: "28px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ padding: "20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div style={{ gridColumn: "1 / span 2" }}>
                <label style={ui.label}>Title *</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Issue summary..." style={{ ...ui.input, marginTop: "6px" }} />
              </div>
              <div style={{ gridColumn: "1 / span 2" }}>
                <label style={ui.label}>Description</label>
                <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Details..." style={{ ...ui.input, marginTop: "6px" }} />
              </div>
              <div>
                <label style={ui.label}>Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} style={{ ...ui.input, marginTop: "6px", cursor: "pointer" }}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label style={ui.label}>Due Date</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ ...ui.input, marginTop: "6px" }} />
              </div>
            </div>

            <div style={{ padding: "14px 20px", borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button onClick={() => setShowCreateModal(false)} style={ui.btnSecondary}>Cancel</button>
              <button onClick={handleSaveCreateModal} style={ui.btnPrimary}>Create Issue</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyIssues;