import { useEffect, useMemo, useState, useCallback } from "react";
import { Search, Plus, X, ChevronDown, Trash2, MoreVertical, Calendar } from "lucide-react";
import {
  getIssues,
  createIssue,
  updateIssue,
  deleteIssue,
} from "../services/issueService";
import { useAuth } from "../context/AuthContext";
import CreateIssuePage from "../components/issue-detail/CreateIssuePage";
import { uploadAttachment } from "../services/attachmentService";
import InsightChart from "../components/shared/InsightChart";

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

const USER_DIRECTORY = {
  1: { name: "Nandita", bg: "#475569" },
  2: { name: "Alex Rivera", bg: "#0f766e" },
  3: { name: "Sarah Chen", bg: "#6d28d9" },
  4: { name: "David Miller", bg: "#b45309" },
};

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
          gap: "6px",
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
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: config.color, flexShrink: 0 }} />
        {config.label}
        <ChevronDown size={11} strokeWidth={2.5} style={{ opacity: 0.6 }} />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            top: "110%",
            right: 0,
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
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: conf.color, flexShrink: 0 }} />
                {conf.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function UserAvatar({ id, size = 24 }) {
  const userInfo = USER_DIRECTORY[id] || { name: id ? `User #${id}` : "Unassigned", bg: "#94a3b8" };
  const initials = id
    ? userInfo.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()
    : "?";
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: userInfo.bg,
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

  const [page, setPage] = useState(1);
  const [size] = useState(10);
  const [total, setTotal] = useState(0);

  const [activeTab, setActiveTab] = useState("assigned");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [viewMode, setViewMode] = useState("table"); // table = "List View", kanban = "Kanban View"

  const [selectedIds, setSelectedIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);

  const [showDrawer, setShowDrawer] = useState(false);
  const [view, setView] = useState("list"); // "list" | "create"
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("open");
  const [assigneeId, setAssigneeId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [dueDate, setDueDate] = useState("");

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

  // Overview stats — right sidebar
  const overview = useMemo(() => {
    const activeCount = tabOnlyIssues.filter((i) => ["open", "in_progress", "reopened"].includes(i.status)).length;
    const highPriorityCount = tabOnlyIssues.filter((i) => ["critical", "high"].includes(i.priority)).length;
    const overdueCount = tabOnlyIssues.filter((i) => {
      if (!i.due_date || ["resolved", "closed"].includes(i.status)) return false;
      return getDueDateInfo(i.due_date).days < 0;
    }).length;
    const resolvedCount = tabOnlyIssues.filter((i) => ["resolved", "closed"].includes(i.status)).length;
    return { activeCount, highPriorityCount, overdueCount, resolvedCount };
  }, [tabOnlyIssues]);

  // Upcoming deadlines — next 3 issues with a future due date, soonest first
  const upcomingDeadlines = useMemo(() => {
    return tabOnlyIssues
      .filter((i) => i.due_date && !["resolved", "closed"].includes(i.status) && getDueDateInfo(i.due_date).days >= 0)
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
      .slice(0, 3);
  }, [tabOnlyIssues]);

  // Recent activity — most recently created issues in this tab, as a simple feed
  // (a full cross-issue activity feed would need a system-wide activity endpoint,
  // which isn't built yet — this approximates it from what's already loaded)
  const recentActivity = useMemo(() => {
    return [...tabOnlyIssues]
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      .slice(0, 3);
  }, [tabOnlyIssues]);

  const alertItems = useMemo(() => {
    return tabOnlyIssues
      .filter((issue) => ["critical", "high"].includes(issue.priority) || (issue.due_date && getDueDateInfo(issue.due_date).days <= 2))
      .slice(0, 4)
      .map((issue) => ({
        id: issue.id,
        title: issue.title,
        type: ["critical", "high"].includes(issue.priority) ? "Urgent" : "Due soon",
        color: ["critical", "high"].includes(issue.priority) ? "#dc2626" : "#b45309",
      }));
  }, [tabOnlyIssues]);

  const chartData = useMemo(() => {
    const counts = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
    tabOnlyIssues.forEach((issue) => {
      counts[issue.status] = (counts[issue.status] || 0) + 1;
    });
    return [
      { label: "Open", value: counts.open || 0, color: "#2563eb" },
      { label: "In progress", value: counts.in_progress || 0, color: "#f59e0b" },
      { label: "Resolved", value: counts.resolved || 0, color: "#16a34a" },
      { label: "Closed", value: counts.closed || 0, color: "#64748b" },
    ];
  }, [tabOnlyIssues]);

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
    setView("create");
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
      if (showDrawer && editingId === id) setShowDrawer(false);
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
        users={Object.entries(USER_DIRECTORY).map(([id, u]) => ({ id: Number(id), name: u.name }))}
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

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
          <div style={{ ...ui.card, padding: "14px 16px", background: "#ffffff" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>Active work</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{overview.activeCount}</div>
          </div>
          <div style={{ ...ui.card, padding: "14px 16px", background: "#ffffff" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#dc2626", textTransform: "uppercase", letterSpacing: "0.08em" }}>Urgent</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{overview.highPriorityCount}</div>
          </div>
          <div style={{ ...ui.card, padding: "14px 16px", background: "#ffffff" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#b45309", textTransform: "uppercase", letterSpacing: "0.08em" }}>Overdue</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{overview.overdueCount}</div>
          </div>
          <div style={{ ...ui.card, padding: "14px 16px", background: "#ffffff" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#15803d", textTransform: "uppercase", letterSpacing: "0.08em" }}>Resolved</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{overview.resolvedCount}</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: "12px", marginTop: "12px" }}>
          <div style={{ ...ui.card, padding: "14px 16px", background: "#ffffff" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>Today’s focus</div>
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {upcomingDeadlines.length === 0 ? (
                <div style={{ fontSize: "13px", color: "#64748b" }}>No urgent deadlines are on the horizon.</div>
              ) : (
                upcomingDeadlines.map((issue) => (
                  <div key={issue.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "8px 10px", borderRadius: "10px", background: "#f8fbff" }}>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{issue.title}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{issue.due_date ? new Date(issue.due_date).toLocaleDateString() : "No due date"}</div>
                    </div>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: "#b45309" }}>{issue.priority?.toUpperCase()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
          <div style={{ ...ui.card, padding: "14px 16px", background: "#ffffff" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#0f766e", textTransform: "uppercase", letterSpacing: "0.08em" }}>Latest activity</div>
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {recentActivity.length === 0 ? (
                <div style={{ fontSize: "13px", color: "#64748b" }}>No recent activity in this view.</div>
              ) : (
                recentActivity.map((issue) => (
                  <div key={issue.id} style={{ padding: "8px 10px", borderRadius: "10px", background: "#f8fafc" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{issue.title}</div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{getRelativeTime(issue.created_at)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "12px" }}>
          <InsightChart title="Status mix" data={chartData} />
          <div style={{ ...ui.card, padding: "14px 16px", background: "#ffffff" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#dc2626", textTransform: "uppercase", letterSpacing: "0.08em" }}>Live alerts</div>
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {alertItems.length === 0 ? (
                <div style={{ fontSize: "13px", color: "#64748b" }}>No active alerts. You are in a good spot.</div>
              ) : (
                alertItems.map((item) => (
                  <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", borderRadius: "10px", background: "#fef2f2" }}>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{item.title}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{item.type}</div>
                    </div>
                    <span style={{ color: item.color, fontSize: "12px", fontWeight: 700 }}>{item.type}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "20px", alignItems: "flex-start", flexWrap: "wrap" }}>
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
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="reopened">Reopened</option>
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
                    style={{
                      ...ui.card,
                      borderLeft: `4px solid ${pConf.accent}`,
                      padding: "16px 18px",
                      cursor: "default",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "16px",
                      flexWrap: "wrap",
                      background: "linear-gradient(145deg, #ffffff 0%, #f8fbff 100%)",
                      transition: "transform 180ms ease, box-shadow 180ms ease",
                    }}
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
                          <UserAvatar id={issue.reporter_id} />
                          <span style={{ fontSize: "13px", fontWeight: 500, color: "#334155" }}>
                            {issue.reporter_id || "—"}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <UserAvatar id={issue.assignee_id} />
                          <span style={{ fontSize: "13px", fontWeight: 500, color: "#334155" }}>
                            {issue.assignee_id || "Unassigned"}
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
                              onClick={() => openDrawer(item)}
                              style={{ ...ui.card, borderLeft: `3px solid ${pConf.accent}`, padding: "10px 12px", cursor: "pointer" }}
                            >
                              <h4 style={{ margin: "0 0 8px", fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>{item.title}</h4>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <UserAvatar id={item.assignee_id} size={20} />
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

        {/* RIGHT SIDEBAR */}
        <div style={{ width: "300px", flexShrink: 0, display: "flex", flexDirection: "column", gap: "16px", position: "sticky", top: "20px" }}>
          {/* OVERVIEW */}
          <div style={{ ...ui.card, padding: "16px", background: "linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)" }}>
            <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Overview</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "12px" }}>
                <div style={{ fontSize: "20px", fontWeight: 700, color: "#2563eb" }}>{overview.activeCount}</div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>Active</div>
              </div>
              <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "12px" }}>
                <div style={{ fontSize: "20px", fontWeight: 700, color: "#b91c1c" }}>{overview.highPriorityCount}</div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>High Priority</div>
              </div>
              <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "12px" }}>
                <div style={{ fontSize: "20px", fontWeight: 700, color: "#b45309" }}>{overview.overdueCount}</div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>Overdue</div>
              </div>
              <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "12px" }}>
                <div style={{ fontSize: "20px", fontWeight: 700, color: "#15803d" }}>{overview.resolvedCount}</div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>Resolved</div>
              </div>
            </div>
          </div>

          {/* UPCOMING DEADLINES */}
          <div style={{ ...ui.card, padding: "16px", background: "linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Upcoming Deadlines</h3>
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p style={{ margin: 0, fontSize: "12.5px", color: "#94a3b8" }}>Nothing due soon.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {upcomingDeadlines.map((issue) => {
                  const info = getDueDateInfo(issue.due_date);
                  return (
                    <div key={issue.id} onClick={() => openDrawer(issue)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                      <span style={{ fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>{issue.title}</span>
                      <span style={{ fontSize: "12px", fontWeight: 600, color: info.color, whiteSpace: "nowrap", marginLeft: "8px" }}>{info.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RECENT ACTIVITY */}
          <div style={{ ...ui.card, padding: "16px", background: "linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Recent Activity</h3>
            {recentActivity.length === 0 ? (
              <p style={{ margin: 0, fontSize: "12.5px", color: "#94a3b8" }}>No recent activity.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {recentActivity.map((issue) => (
                  <div key={issue.id} style={{ display: "flex", gap: "10px" }}>
                    <UserAvatar id={issue.reporter_id} size={26} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "12.5px", color: "#475569" }}>
                        <strong style={{ color: "#0f172a" }}>{USER_DIRECTORY[issue.reporter_id]?.name || "Someone"}</strong> reported issue
                      </div>
                      <div style={{ fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>{issue.title}</div>
                      <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "2px" }}>{getRelativeTime(issue.created_at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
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

            <div style={{ flex: 1, padding: "20px", overflowY: "auto", background: "#f8fafc" }}>
              <div style={{ ...ui.card, padding: "16px", background: "linear-gradient(135deg, #eff6ff 0%, #f8fbff 100%)", marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>Issue workspace</div>
                    <h3 style={{ margin: "4px 0", fontSize: "20px", color: "#0f172a" }}>{title || "Untitled issue"}</h3>
                    <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>Keep ownership, timing, and follow-up actions in one place.</p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ padding: "6px 10px", borderRadius: "999px", background: "#ffffff", color: "#0f172a", fontSize: "12px", fontWeight: 700 }}>
                      {STATUS_CONFIG[status]?.label || status}
                    </span>
                    <span style={{ padding: "6px 10px", borderRadius: "999px", background: "#ffffff", color: "#b45309", fontSize: "12px", fontWeight: 700 }}>
                      {PRIORITY_CONFIG[priority]?.label || priority}
                    </span>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px", marginTop: "12px" }}>
                  <div style={{ background: "#ffffff", borderRadius: "10px", padding: "10px 12px" }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Reporter</div>
                    <div style={{ marginTop: "4px", fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{user?.name || user?.username || "You"}</div>
                  </div>
                  <div style={{ background: "#ffffff", borderRadius: "10px", padding: "10px 12px" }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Assignee</div>
                    <div style={{ marginTop: "4px", fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{assigneeId ? USER_DIRECTORY[Number(assigneeId)]?.name || assigneeId : "Unassigned"}</div>
                  </div>
                  <div style={{ background: "#ffffff", borderRadius: "10px", padding: "10px 12px" }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Group</div>
                    <div style={{ marginTop: "4px", fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{GROUP_DIRECTORY[Number(groupId)]?.name || "No group"}</div>
                  </div>
                  <div style={{ background: "#ffffff", borderRadius: "10px", padding: "10px 12px" }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Due</div>
                    <div style={{ marginTop: "4px", fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{dueDate ? new Date(dueDate).toLocaleDateString() : "No due date"}</div>
                  </div>
                </div>
              </div>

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
                  <label style={ui.label}>Assignee</label>
                  <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} style={{ ...ui.input, marginTop: "6px", cursor: "pointer" }}>
                    <option value="">Unassigned</option>
                    {Object.entries(USER_DIRECTORY).map(([id, userEntry]) => (
                      <option key={id} value={id}>{userEntry.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={ui.label}>Group</label>
                  <select value={groupId} onChange={(e) => setGroupId(e.target.value)} style={{ ...ui.input, marginTop: "6px", cursor: "pointer" }}>
                    <option value="">No group</option>
                    {Object.entries(GROUP_DIRECTORY).map(([id, group]) => (
                      <option key={id} value={id}>{group.name}</option>
                    ))}
                  </select>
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
    </div>
  );
}

export default MyIssues;