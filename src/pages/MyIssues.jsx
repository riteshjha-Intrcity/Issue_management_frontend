import { useEffect, useMemo, useState, useCallback } from "react";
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
  1: { name: "Nandita", role: "Frontend Dev", bg: "#2563eb" },
  2: { name: "Alex Rivera", role: "Backend Dev", bg: "#10b981" },
  3: { name: "Sarah Chen", role: "Product Manager", bg: "#8b5cf6" },
  4: { name: "David Miller", role: "QA Engineer", bg: "#f59e0b" },
};

const STATUS_CONFIG = {
  open: { label: "Open", bg: "#dcfce7", color: "#15803d", dot: "#22c55e" },
  in_progress: { label: "In Progress", bg: "#fef3c7", color: "#b45309", dot: "#f59e0b" },
  resolved: { label: "Resolved", bg: "#e0e7ff", color: "#4338ca", dot: "#6366f1" },
  closed: { label: "Closed", bg: "#f1f5f9", color: "#475569", dot: "#94a3b8" },
  reopened: { label: "Reopened", bg: "#fae8ff", color: "#86198f", dot: "#d946ef" },
};

const PRIORITY_CONFIG = {
  critical: { label: "Critical", bg: "#fee2e2", color: "#b91c1c", icon: "🔥" },
  high: { label: "High", bg: "#ffedd5", color: "#c2410c", icon: "⚡" },
  medium: { label: "Medium", bg: "#fef9c3", color: "#a16207", icon: "📌" },
  low: { label: "Low", bg: "#f0fdf4", color: "#15803d", icon: "🌱" },
};

// Due Date Urgency Calculator
function getDueDateUrgency(dueDateStr) {
  if (!dueDateStr) return null;
  const targetDate = new Date(dueDateStr);
  if (isNaN(targetDate.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: `Overdue by ${Math.abs(diffDays)}d`,
      bg: "#fee2e2",
      color: "#b91c1c",
      icon: "⚠️",
      urgency: "overdue",
    };
  } else if (diffDays <= 3) {
    return {
      label: diffDays === 0 ? "Due Today" : `Due in ${diffDays}d`,
      bg: "#ffedd5",
      color: "#c2410c",
      icon: "⏳",
      urgency: "soon",
    };
  } else {
    return {
      label: targetDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      bg: "#f1f5f9",
      color: "#475569",
      icon: "📅",
      urgency: "normal",
    };
  }
}

function DueDateBadge({ dueDate }) {
  const info = getDueDateUrgency(dueDate);
  if (!info) return <span style={{ color: "#94a3b8", fontSize: "13px" }}>—</span>;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        padding: "3px 8px",
        borderRadius: "6px",
        background: info.bg,
        color: info.color,
        fontWeight: 600,
        fontSize: "12px",
      }}
    >
      <span>{info.icon}</span>
      {info.label}
    </span>
  );
}

// Fast Fast-Changer Dropdown Status Pill
function InlineStatusPill({ status, onStatusChange }) {
  const [open, setOpen] = useState(false);

  const config = STATUS_CONFIG[status?.toLowerCase()] || {
    label: status || "Unknown",
    bg: "#f1f5f9",
    color: "#475569",
    dot: "#94a3b8",
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
        title="Click to fast-change status"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          padding: "4px 10px",
          borderRadius: "9999px",
          background: config.bg,
          color: config.color,
          fontWeight: 700,
          fontSize: "12px",
          border: "none",
          cursor: "pointer",
          transition: "transform 0.15s ease",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.04)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        <span
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "50%",
            background: config.dot,
            boxShadow: `0 0 6px ${config.dot}`,
          }}
        />
        {config.label}
        <span style={{ fontSize: "10px", opacity: 0.6 }}>▼</span>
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
            border: "1px solid #e2e8f0",
            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
            zIndex: 1000,
            padding: "4px",
            minWidth: "130px",
          }}
        >
          {Object.keys(STATUS_CONFIG).map((stKey) => {
            const stConf = STATUS_CONFIG[stKey];
            return (
              <button
                key={stKey}
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(stKey);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  background: status === stKey ? "#f1f5f9" : "transparent",
                  border: "none",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: stConf.color,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = status === stKey ? "#f1f5f9" : "transparent")
                }
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: stConf.dot,
                  }}
                />
                {stConf.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PriorityPill({ priority }) {
  const config = PRIORITY_CONFIG[priority?.toLowerCase()] || {
    label: priority || "Normal",
    bg: "#f1f5f9",
    color: "#475569",
    icon: "🔹",
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        padding: "4px 10px",
        borderRadius: "6px",
        background: config.bg,
        color: config.color,
        fontWeight: 700,
        fontSize: "12px",
      }}
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  );
}

function UserBadge({ id, fallbackRole = "Member" }) {
  if (!id) {
    return (
      <span style={{ fontSize: "13px", color: "#94a3b8", fontStyle: "italic" }}>
        Unassigned
      </span>
    );
  }

  const userInfo = USER_DIRECTORY[id] || {
    name: `User #${id}`,
    role: fallbackRole,
    bg: "#64748b",
  };

  const initials = userInfo.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        background: "#f8fafc",
        padding: "3px 8px 3px 4px",
        borderRadius: "20px",
        border: "1px solid #e2e8f0",
      }}
    >
      <div
        style={{
          width: "24px",
          height: "24px",
          borderRadius: "50%",
          background: userInfo.bg,
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "10px",
          fontWeight: 700,
          boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
        }}
      >
        {initials}
      </div>
      <span style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>
        {userInfo.name}
      </span>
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

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [viewMode, setViewMode] = useState("table"); // 'table' | 'kanban'

  const [selectedIds, setSelectedIds] = useState([]);

  // Drawer & Modal State
  const [showDrawer, setShowDrawer] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("open");
  const [assigneeId, setAssigneeId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [dueDate, setDueDate] = useState("");

  const totalPages = useMemo(() => {
    return Math.ceil(total / size) || 1;
  }, [total, size]);

  useEffect(() => {
    let ignore = false;

    async function fetchIssues() {
      try {
        setLoading(true);
        setError("");

        const params = { page, size };
        if (search.trim()) params.search = search;
        if (statusFilter) params.status = statusFilter;
        if (priorityFilter) params.priority = priorityFilter;

        const res = await getIssues(params);
        if (!ignore) {
          const items = res.data?.items;
          if (items && items.length > 0) {
            setIssues(items);
            setTotal(res.data.total || items.length);
          } else {
            let filtered = MOCK_INITIAL_ISSUES;
            if (search.trim()) {
              filtered = filtered.filter((i) =>
                i.title.toLowerCase().includes(search.toLowerCase())
              );
            }
            if (statusFilter) {
              filtered = filtered.filter((i) => i.status === statusFilter);
            }
            if (priorityFilter) {
              filtered = filtered.filter((i) => i.priority === priorityFilter);
            }
            setIssues(filtered);
            setTotal(filtered.length);
          }
          setSelectedIds([]);
        }
      } catch (err) {
        if (!ignore) {
          console.warn("Backend offline, using sample demonstration issues:", err);
          let filtered = MOCK_INITIAL_ISSUES;
          if (search.trim()) {
            filtered = filtered.filter((i) =>
              i.title.toLowerCase().includes(search.toLowerCase())
            );
          }
          if (statusFilter) {
            filtered = filtered.filter((i) => i.status === statusFilter);
          }
          if (priorityFilter) {
            filtered = filtered.filter((i) => i.priority === priorityFilter);
          }
          setIssues(filtered);
          setTotal(filtered.length);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchIssues();

    return () => {
      ignore = true;
    };
  }, [page, size, search, statusFilter, priorityFilter]);

  const loadIssues = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, size };
      if (search.trim()) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const res = await getIssues(params);
      const items = res.data?.items;
      if (items && items.length > 0) {
        setIssues(items);
        setTotal(res.data.total || items.length);
      } else {
        setIssues(MOCK_INITIAL_ISSUES);
        setTotal(MOCK_INITIAL_ISSUES.length);
      }
      setSelectedIds([]);
    } catch (err) {
      console.warn("Backend offline, using sample demonstration issues:", err);
      setIssues(MOCK_INITIAL_ISSUES);
      setTotal(MOCK_INITIAL_ISSUES.length);
    } finally {
      setLoading(false);
    }
  }, [page, size, search, statusFilter, priorityFilter]);

  // Fast inline status change handler
  async function handleFastStatusChange(issueId, newStatus) {
    setIssues((prev) =>
      prev.map((item) => (item.id === issueId ? { ...item, status: newStatus } : item))
    );

    try {
      await updateIssue(issueId, { status: newStatus });
    } catch {
      console.warn("Backend offline during fast status change, saved locally.");
    }
  }

  // Metrics for KPI Cards
  const metrics = useMemo(() => {
    const active = issues.filter(
      (i) => i.status === "open" || i.status === "in_progress" || i.status === "reopened"
    ).length;
    const criticalOrHigh = issues.filter(
      (i) => i.priority === "critical" || i.priority === "high"
    ).length;
    const resolved = issues.filter(
      (i) => i.status === "resolved" || i.status === "closed"
    ).length;

    return { total, active, criticalOrHigh, resolved };
  }, [issues, total]);

  // Kanban Columns Data Categorization
  const kanbanColumns = useMemo(() => {
    return {
      todo: {
        title: "📌 To Do / Open",
        color: "#22c55e",
        items: issues.filter((i) => i.status === "open" || i.status === "reopened"),
      },
      in_progress: {
        title: "⚡ In Progress",
        color: "#f59e0b",
        items: issues.filter((i) => i.status === "in_progress"),
      },
      resolved: {
        title: "🎯 Resolved",
        color: "#6366f1",
        items: issues.filter((i) => i.status === "resolved"),
      },
      closed: {
        title: "✅ Done / Closed",
        color: "#64748b",
        items: issues.filter((i) => i.status === "closed"),
      },
    };
  }, [issues]);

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
    setAssigneeId(issue.assignee_id || "");
    setGroupId(issue.group_id || "");
    setEstimatedHours(issue.estimated_hours || "");
    setDueDate(issue.due_date ? issue.due_date.substring(0, 10) : "");
    setShowDrawer(true);
  }

  async function handleSaveDrawer() {
    if (!title.trim()) {
      alert("Please enter a title for the issue.");
      return;
    }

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
    } catch {
      console.warn("Backend offline during save, updated local state.");
      setIssues((prev) =>
        prev.map((i) =>
          i.id === editingId
            ? {
                ...i,
                title,
                description,
                priority,
                status,
                assignee_id: assigneeId ? Number(assigneeId) : null,
                group_id: groupId ? Number(groupId) : null,
                estimated_hours: estimatedHours ? Number(estimatedHours) : null,
                due_date: dueDate || null,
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
    } catch {
      console.warn("Backend offline during create, created local issue.");
      const newObj = {
        id: Date.now(),
        title,
        description,
        priority,
        status: "open",
        reporter_id: user?.id || 1,
        assignee_id: assigneeId ? Number(assigneeId) : null,
        group_id: groupId ? Number(groupId) : null,
        estimated_hours: estimatedHours ? Number(estimatedHours) : null,
        due_date: dueDate || null,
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
    } catch {
      console.warn("Backend offline during delete, removed locally.");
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
    } catch {
      setIssues((prev) => prev.filter((i) => !selectedIds.includes(i.id)));
      setSelectedIds([]);
    }
  }

  function toggleSelectOne(id, e) {
    if (e) e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const allSelected =
    issues.length > 0 && issues.every((i) => selectedIds.includes(i.id));

  function toggleSelectAll(e) {
    if (e) e.stopPropagation();
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(issues.map((i) => i.id));
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setPage(1);
  }

  return (
    <div style={{ maxWidth: "1400px", margin: "0 auto" }} className="animate-fade-in">
      {/* PAGE HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "24px",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "13px",
              color: "#64748b",
              fontWeight: 500,
              marginBottom: "4px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span>Dashboard</span>
            <span>/</span>
            <span style={{ color: "#2563eb", fontWeight: 600 }}>My Issues</span>
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: "26px",
              fontWeight: 800,
              color: "#0f172a",
              letterSpacing: "-0.02em",
            }}
          >
            My Workspace Issues
          </h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "14px" }}>
            Click any row/card to open the <strong>Slide-Over Inspector Drawer</strong> or click status pills to fast-change status.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          style={{
            background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
            color: "#ffffff",
            border: "none",
            padding: "10px 20px",
            borderRadius: "8px",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-1px)")}
          onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
        >
          <span style={{ fontSize: "18px", lineHeight: 1 }}>+</span> New Issue
        </button>
      </div>

      {/* KPI METRICS OVERVIEW */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Total Loaded
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
            {metrics.total}
          </div>
          <div style={{ fontSize: "12px", color: "#2563eb", marginTop: "4px", fontWeight: 500 }}>
            📌 In current view
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Active Workload
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#b45309", marginTop: "4px" }}>
            {metrics.active}
          </div>
          <div style={{ fontSize: "12px", color: "#d97706", marginTop: "4px", fontWeight: 500 }}>
            🟡 Open or In-Progress
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid #fee2e2",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: "12px", color: "#b91c1c", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            High & Critical
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#dc2626", marginTop: "4px" }}>
            {metrics.criticalOrHigh}
          </div>
          <div style={{ fontSize: "12px", color: "#ef4444", marginTop: "4px", fontWeight: 500 }}>
            🔥 Needs immediate focus
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Completed / Closed
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#16a34a", marginTop: "4px" }}>
            {metrics.resolved}
          </div>
          <div style={{ fontSize: "12px", color: "#16a34a", marginTop: "4px", fontWeight: 500 }}>
            ✅ Resolved items
          </div>
        </div>
      </div>

      {/* FILTER & CONTROL BAR */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "12px",
          padding: "16px 20px",
          border: "1px solid #e2e8f0",
          marginBottom: "20px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          display: "flex",
          flexWrap: "wrap",
          gap: "14px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", flex: 1 }}>
          {/* Search Box */}
          <div style={{ position: "relative", minWidth: "260px" }}>
            <span
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
                fontSize: "14px",
              }}
            >
              🔍
            </span>
            <input
              placeholder="Search by title..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              style={{
                width: "100%",
                padding: "9px 12px 9px 36px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </div>

          {/* Quick Status Chips */}
          <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
            {[
              { id: "", label: "All Status" },
              { id: "open", label: "Open" },
              { id: "in_progress", label: "In Progress" },
              { id: "resolved", label: "Resolved" },
              { id: "closed", label: "Closed" },
            ].map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => {
                    setPage(1);
                    setStatusFilter(chip.id);
                  }}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "13px",
                    fontWeight: 600,
                    border: active ? "1px solid #2563eb" : "1px solid #e2e8f0",
                    background: active ? "#eff6ff" : "#ffffff",
                    color: active ? "#2563eb" : "#64748b",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Priority Select Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPage(1);
              setPriorityFilter(e.target.value);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              fontWeight: 500,
              color: "#334155",
              background: "#ffffff",
              cursor: "pointer",
              outline: "none",
            }}
          >
            <option value="">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {(search || statusFilter || priorityFilter) && (
            <button
              onClick={clearFilters}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "none",
                background: "#f1f5f9",
                color: "#64748b",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Action Controls & View Switcher */}
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {selectedIds.length > 0 && (
            <button
              onClick={handleBulkDelete}
              style={{
                background: "#ef4444",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Delete Selected ({selectedIds.length})
            </button>
          )}

          {/* View Mode Toggle */}
          <div
            style={{
              display: "flex",
              background: "#f1f5f9",
              borderRadius: "8px",
              padding: "3px",
              border: "1px solid #e2e8f0",
            }}
          >
            <button
              onClick={() => setViewMode("table")}
              style={{
                border: "none",
                background: viewMode === "table" ? "#ffffff" : "transparent",
                color: viewMode === "table" ? "#0f172a" : "#64748b",
                boxShadow: viewMode === "table" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              📋 Table
            </button>
            <button
              onClick={() => setViewMode("kanban")}
              style={{
                border: "none",
                background: viewMode === "kanban" ? "#ffffff" : "transparent",
                color: viewMode === "kanban" ? "#0f172a" : "#64748b",
                boxShadow: viewMode === "kanban" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              📊 Kanban Board
            </button>
          </div>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          style={{
            padding: "16px",
            borderRadius: "10px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#dc2626",
            fontWeight: 600,
            marginBottom: "20px",
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      {loading ? (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            padding: "60px",
            textAlign: "center",
            color: "#64748b",
            fontWeight: 600,
            fontSize: "16px",
            border: "1px solid #e2e8f0",
          }}
        >
          Loading workspace issues...
        </div>
      ) : issues.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            padding: "60px 20px",
            textAlign: "center",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>📂</div>
          <h3 style={{ margin: 0, color: "#0f172a", fontSize: "18px" }}>No Issues Found</h3>
          <p style={{ margin: "6px 0 16px", color: "#64748b", fontSize: "14px" }}>
            No tickets match your filter criteria or search query.
          </p>
          <button
            onClick={openCreateModal}
            style={{
              background: "#2563eb",
              color: "#fff",
              border: "none",
              padding: "9px 18px",
              borderRadius: "6px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Create First Issue
          </button>
        </div>
      ) : viewMode === "table" ? (
        /* TABLE VIEW */
        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            overflow: "hidden",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "14px 16px", width: "40px" }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    style={{ cursor: "pointer" }}
                  />
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  ID
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Title
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Fast Status
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Priority
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Due Urgency
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Reporter
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Assignee
                </th>
                <th style={{ padding: "14px 16px", fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase", textAlign: "right" }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {issues.map((issue) => {
                const isSelected = selectedIds.includes(issue.id);
                return (
                  <tr
                    key={issue.id}
                    onClick={() => openDrawer(issue)}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: isSelected ? "#eff6ff" : "transparent",
                      cursor: "pointer",
                      transition: "background 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.background = "#f8fafc";
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.background = "transparent";
                    }}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => toggleSelectOne(issue.id, e)}
                        style={{ cursor: "pointer" }}
                      />
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: "13px", fontWeight: 700, color: "#2563eb" }}>
                      #{issue.id}
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: "14px", fontWeight: 600, color: "#0f172a", maxWidth: "300px" }}>
                      {issue.title}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <InlineStatusPill
                        status={issue.status}
                        onStatusChange={(newSt) => handleFastStatusChange(issue.id, newSt)}
                      />
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <PriorityPill priority={issue.priority} />
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <DueDateBadge dueDate={issue.due_date} />
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <UserBadge id={issue.reporter_id} fallbackRole="Reporter" />
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <UserBadge id={issue.assignee_id} fallbackRole="Assignee" />
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: "6px" }}>
                        <button
                          onClick={(e) => handleDelete(issue.id, e)}
                          title="Delete Issue"
                          style={{
                            padding: "5px 10px",
                            borderRadius: "6px",
                            border: "1px solid #fecaca",
                            background: "#fef2f2",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#dc2626",
                            cursor: "pointer",
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* KANBAN BOARD VIEW */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "20px",
            alignItems: "start",
          }}
        >
          {Object.keys(kanbanColumns).map((colKey) => {
            const col = kanbanColumns[colKey];
            return (
              <div
                key={colKey}
                style={{
                  background: "#f8fafc",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  padding: "16px",
                  minHeight: "450px",
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                    paddingBottom: "10px",
                    borderBottom: `2px solid ${col.color}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                      {col.title}
                    </span>
                  </div>
                  <span
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "12px",
                      padding: "2px 8px",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#475569",
                    }}
                  >
                    {col.items.length}
                  </span>
                </div>

                {/* Column Cards List */}
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {col.items.length === 0 ? (
                    <div
                      style={{
                        padding: "30px 10px",
                        textAlign: "center",
                        fontSize: "13px",
                        color: "#94a3b8",
                        border: "2px dashed #e2e8f0",
                        borderRadius: "8px",
                      }}
                    >
                      No issues in this stage
                    </div>
                  ) : (
                    col.items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => openDrawer(item)}
                        style={{
                          background: "#ffffff",
                          borderRadius: "10px",
                          padding: "14px 16px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                          cursor: "pointer",
                          transition: "transform 0.15s ease, boxShadow 0.15s ease",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "translateY(-2px)";
                          e.currentTarget.style.boxShadow = "0 6px 12px rgba(0,0,0,0.06)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "translateY(0)";
                          e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.04)";
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "8px",
                          }}
                        >
                          <span style={{ fontSize: "11px", fontWeight: 800, color: "#2563eb" }}>
                            #{item.id}
                          </span>
                          <DueDateBadge dueDate={item.due_date} />
                        </div>

                        <h4
                          style={{
                            margin: "0 0 10px 0",
                            fontSize: "14px",
                            fontWeight: 700,
                            color: "#0f172a",
                            lineHeight: "1.4",
                          }}
                        >
                          {item.title}
                        </h4>

                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            paddingTop: "10px",
                            borderTop: "1px solid #f1f5f9",
                          }}
                        >
                          <PriorityPill priority={item.priority} />
                          <UserBadge id={item.assignee_id} fallbackRole="Assignee" />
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
      <div
        style={{
          marginTop: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <span style={{ fontSize: "14px", color: "#64748b", fontWeight: 500 }}>
          Showing <strong>{issues.length}</strong> of <strong>{total}</strong> issues
        </span>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: page === 1 ? "#f1f5f9" : "#ffffff",
              color: page === 1 ? "#94a3b8" : "#334155",
              fontSize: "13px",
              fontWeight: 600,
              cursor: page === 1 ? "not-allowed" : "pointer",
            }}
          >
            ← Previous
          </button>

          <span style={{ fontSize: "14px", fontWeight: 600, color: "#334155", padding: "0 8px" }}>
            Page {page} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: page >= totalPages ? "#f1f5f9" : "#ffffff",
              color: page >= totalPages ? "#94a3b8" : "#334155",
              fontSize: "13px",
              fontWeight: 600,
              cursor: page >= totalPages ? "not-allowed" : "pointer",
            }}
          >
            Next →
          </button>
        </div>
      </div>

      {/* SLIDE-OVER INSPECTOR DRAWER (RIGHT-HAND SIDE PANEL) */}
      {showDrawer && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.4)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            justifyContent: "flex-end",
          }}
          onClick={() => setShowDrawer(false)}
        >
          <div
            className="animate-slide-in-right"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "540px",
              height: "100vh",
              background: "#ffffff",
              boxShadow: "-10px 0 30px rgba(0, 0, 0, 0.15)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ background: "#eff6ff", color: "#2563eb", fontWeight: 800, fontSize: "13px", padding: "4px 8px", borderRadius: "6px" }}>
                  Issue #{editingId}
                </span>
                <span style={{ fontSize: "13px", color: "#64748b", fontWeight: 600 }}>Inspector</span>
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button
                  onClick={(e) => handleDelete(editingId, e)}
                  title="Delete Issue"
                  style={{
                    border: "none",
                    background: "#fee2e2",
                    color: "#b91c1c",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Delete
                </button>
                <button
                  onClick={() => setShowDrawer(false)}
                  style={{
                    border: "none",
                    background: "#e2e8f0",
                    borderRadius: "50%",
                    width: "30px",
                    height: "30px",
                    fontSize: "14px",
                    cursor: "pointer",
                    color: "#475569",
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div style={{ flex: 1, padding: "24px", overflowY: "auto" }}>
              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                  Issue Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "#0f172a",
                    outline: "none",
                    fontFamily: "inherit",
                  }}
                />
              </div>

              {/* Status & Priority Quick Bar */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "20px", background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "4px" }}>
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                    <option value="reopened">Reopened</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "4px" }}>
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                  Description & Context
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add detailed information..."
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                    outline: "none",
                    resize: "vertical",
                    fontFamily: "inherit",
                    lineHeight: "1.5",
                  }}
                />
              </div>

              {/* Meta Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "4px" }}>
                    Assignee ID
                  </label>
                  <input
                    type="number"
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "4px" }}>
                    Group ID
                  </label>
                  <input
                    type="number"
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "4px" }}>
                    Estimated Hours
                  </label>
                  <input
                    type="number"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "4px" }}>
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div
              style={{
                padding: "16px 24px",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "flex-end",
                gap: "12px",
                background: "#f8fafc",
              }}
            >
              <button
                onClick={() => setShowDrawer(false)}
                style={{
                  padding: "9px 18px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontWeight: 600,
                  fontSize: "14px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleSaveDrawer}
                style={{
                  padding: "9px 22px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#2563eb",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "14px",
                  cursor: "pointer",
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW ISSUE MODAL */}
      {showCreateModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "600px",
              background: "#ffffff",
              borderRadius: "16px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                Create New Issue
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: "50%",
                  width: "30px",
                  height: "30px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "24px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div style={{ gridColumn: "1 / span 2" }}>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px" }}>Title *</label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Issue summary..."
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                  />
                </div>

                <div style={{ gridColumn: "1 / span 2" }}>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px" }}>Description</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Details..."
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px" }}>Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, marginBottom: "6px" }}>Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
            </div>

            <div style={{ padding: "16px 24px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: "10px", background: "#f8fafc" }}>
              <button onClick={() => setShowCreateModal(false)} style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>Cancel</button>
              <button onClick={handleSaveCreateModal} style={{ padding: "8px 18px", borderRadius: "6px", border: "none", background: "#2563eb", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Create Issue</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyIssues;