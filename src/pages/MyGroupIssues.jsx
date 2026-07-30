import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { getIssues, getIssue, updateIssue } from "../services/issueService";
import { getComments, createComment, updateComment, deleteComment } from "../services/commentService";
import { getActivities } from "../services/activityService";
import { getGroup, getGroups, getMembers } from "../services/groupService";
import { getUsers } from "../services/userService";
import { getAttachments, uploadAttachment, deleteAttachment } from "../services/attachmentService";
import CreateGroupDialog from "../components/groups/CreateGroupDialog";
import InsightChart from "../components/shared/InsightChart";
import "../components/groups/myGroupIssues.css";

// ============================================================
// Metadata
// ============================================================

const STATUS_META = {
  open: { label: "Open", color: "#2f8a4e" },
  in_progress: { label: "In Progress", color: "#b7791f" },
  resolved: { label: "Resolved", color: "#2f7ddb" },
  reopened: { label: "Reopened", color: "#8e44ad" },
  closed: { label: "Closed", color: "#6b7280" },
};

const PRIORITY_META = {
  critical: { label: "Critical", color: "#7a0d0d" },
  high: { label: "High", color: "#c0392b" },
  medium: { label: "Medium", color: "#b7791f" },
  low: { label: "Low", color: "#2f8a4e" },
};

const FIELD_LABELS = {
  status: "Status",
  priority: "Priority",
  assignee_id: "Assignee",
  group_id: "Group",
  title: "Title",
  description: "Description",
  due_date: "Due Date",
  estimated_hours: "Estimated Hours",
  actual_hours: "Actual Hours",
};

function metaFor(table, rawValue) {
  if (!rawValue) return { label: "—", color: "#9ca3af" };
  const key = String(rawValue).toLowerCase();
  if (table[key]) return table[key];
  const label = key
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  return { label, color: "#9ca3af" };
}

function prettifyField(fieldName) {
  if (!fieldName) return "";
  const key = fieldName.toLowerCase();
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return fieldName
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString();
}

function timeAgo(iso) {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diffMs = Date.now() - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

// ============================================================
// Icons (inline SVG — no emoji)
// ============================================================

function IconSearch(props) {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" {...props}>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function IconClipboard(props) {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" {...props}>
      <rect x="6" y="4" width="12" height="17" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 4V3.5A1.5 1.5 0 0110.5 2h3A1.5 1.5 0 0115 3.5V4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 11h6M9 15h6M9 7h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconMessage(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <path
        d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v7A2.5 2.5 0 0117.5 15H10l-4.5 4v-4H6.5A2.5 2.5 0 014 12.5v-7z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconImage(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M20 15.5l-4.8-4.8a1.5 1.5 0 00-2.1 0L4 19" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function IconFile(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <path d="M6 3.5h8l5 5V19a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 016 19V5A1.5 1.5 0 016 3.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M14 3.5V8a1 1 0 001 1h4" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function IconArrowLeft(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconPlus(props) {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" {...props}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function IconDownload(props) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" {...props}>
      <path d="M12 3v12m0 0l-4-4m4 4l4-4M5 19h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconTrash(props) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" {...props}>
      <path d="M5 7h14M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-9 0l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconPencil(props) {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" {...props}>
      <path d="M16.5 3.5l4 4L7 21l-4.5 1L4 17.5 16.5 3.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function IconCheck(props) {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" {...props}>
      <path d="M5 12.5l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconX(props) {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" {...props}>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// ============================================================
// Small shared components
// ============================================================

function Tag({ text, color }) {
  return (
    <span className="issue-tag" style={{ "--tag-color": color }}>
      <span className="issue-tag-dot" />
      <span>{text}</span>
    </span>
  );
}

function Spinner() {
  return <span className="loading-spinner" />;
}

function InlineStatus({ text }) {
  return (
    <div className="inline-loading">
      <Spinner />
      <span>{text}</span>
    </div>
  );
}

function StatCard({ label, value, color, active, onClick }) {
  return (
    <button
      type="button"
      className={`stat-card${active ? " active" : ""}`}
      style={{ "--stat-color": color }}
      onClick={onClick}
    >
      <span className="stat-card-num">{value}</span>
      <span className="stat-card-label">{label}</span>
    </button>
  );
}

const PAGE_SIZE = 15;

/* ============================================================
   ISSUE LIST VIEW (full page)
============================================================ */

function IssueListView({ groupId, onOpenTicket, userName, groupName, onCreateGroup }) {
  const [issues, setIssues] = useState([]);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getIssues({
        group_id: groupId,
        search: searchTerm || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        page,
        size: PAGE_SIZE,
        sort_by: "created_at",
        sort_order: "desc",
      });
      setIssues(res.data.items);
      setTotal(res.data.total);
    } catch (err) {
      setError("Couldn't load tickets. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [groupId, searchTerm, statusFilter, priorityFilter, page]);

  const fetchCounts = useCallback(async () => {
    try {
      const res = await getIssues({ group_id: groupId, page: 1, size: 1000 });
      const items = res.data.items || [];
      const counts = {};
      items.forEach((i) => {
        counts[i.status] = (counts[i.status] || 0) + 1;
      });
      setStatusCounts(counts);
    } catch {
      // non-fatal
    }
  }, [groupId]);

  useEffect(() => {
    const t = setTimeout(fetchIssues, 300);
    return () => clearTimeout(t);
  }, [fetchIssues]);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilterCount = [statusFilter, priorityFilter].filter(Boolean).length;
  const allCount = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  const upcomingDeadlines = useMemo(() => {
    return issues
      .filter((issue) => issue.due_date && !["resolved", "closed"].includes(issue.status))
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
      .slice(0, 3);
  }, [issues]);

  const priorityWatch = useMemo(() => {
    return issues.filter((issue) => ["critical", "high"].includes(issue.priority)).slice(0, 3);
  }, [issues]);

  const chartData = useMemo(() => {
    const counts = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
    issues.forEach((issue) => {
      counts[issue.status] = (counts[issue.status] || 0) + 1;
    });
    return [
      { label: "Open", value: counts.open || 0, color: "#2563eb" },
      { label: "In progress", value: counts.in_progress || 0, color: "#f59e0b" },
      { label: "Resolved", value: counts.resolved || 0, color: "#16a34a" },
      { label: "Closed", value: counts.closed || 0, color: "#64748b" },
    ];
  }, [issues]);

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ""
      : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  return (
    <div className="issues-page">
      <div className="issues-page-header">
        <div>
          <div className="issues-breadcrumb">
            <span>Dashboard</span>
            <span className="breadcrumb-sep">/</span>
            <span>Groups</span>
            {groupName && (
              <>
                <span className="breadcrumb-sep">/</span>
                <span>{groupName}</span>
              </>
            )}
            <span className="breadcrumb-sep">/</span>
            <span className="breadcrumb-current">Tickets</span>
          </div>
          <h1>My Group Tickets</h1>
          <p>Tickets visible to everyone in this group.</p>
        </div>
        <button
          type="button"
          className="toolbar-create-btn"
          onClick={onCreateGroup}
          style={{
            padding: "10px 14px",
            borderRadius: "10px",
            border: "1px solid #dbeafe",
            background: "#eff6ff",
            color: "#1d4ed8",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          + Create Group
        </button>
      </div>

      <div className="issues-stats">
        <StatCard
          label="All"
          value={allCount}
          color="#1f6fd6"
          active={statusFilter === ""}
          onClick={() => setStatusFilter("")}
        />
        {Object.entries(STATUS_META).map(([k, v]) => (
          <StatCard
            key={k}
            label={v.label}
            value={statusCounts[k] || 0}
            color={v.color}
            active={statusFilter === k}
            onClick={() => setStatusFilter(statusFilter === k ? "" : k)}
          />
        ))}
      </div>

      <div style={{ display: "grid", gap: "12px", margin: "16px 0" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>Open tickets</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{statusCounts.open || 0}</div>
          </div>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#dc2626", textTransform: "uppercase", letterSpacing: "0.08em" }}>Priority watch</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{priorityWatch.length}</div>
          </div>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#b45309", textTransform: "uppercase", letterSpacing: "0.08em" }}>Upcoming</div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "6px" }}>{upcomingDeadlines.length}</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: "12px" }}>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>Upcoming deadlines</div>
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {upcomingDeadlines.length === 0 ? (
                <div style={{ fontSize: "13px", color: "#64748b" }}>No deadlines are approaching.</div>
              ) : (
                upcomingDeadlines.map((issue) => (
                  <div key={issue.id} style={{ padding: "8px 10px", borderRadius: "10px", background: "#f8fbff" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{issue.title}</div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{formatDate(issue.due_date)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#0f766e", textTransform: "uppercase", letterSpacing: "0.08em" }}>Priority watch</div>
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {priorityWatch.length === 0 ? (
                <div style={{ fontSize: "13px", color: "#64748b" }}>No critical or high urgency issues right now.</div>
              ) : (
                priorityWatch.map((issue) => (
                  <div key={issue.id} style={{ padding: "8px 10px", borderRadius: "10px", background: "#fef2f2" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{issue.title}</div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{PRIORITY_META[issue.priority]?.label || issue.priority}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <InsightChart title="Status mix" data={chartData} />
      </div>

      <div className="issues-toolbar">
        <div className="toolbar-search">
          <IconSearch className="toolbar-search-icon" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title..."
          />
        </div>

        <div className="toolbar-select">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-select">
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All Priorities</option>
            {Object.entries(PRIORITY_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        {activeFilterCount > 0 && (
          <button
            className="toolbar-clear"
            onClick={() => {
              setStatusFilter("");
              setPriorityFilter("");
            }}
          >
            Clear filters
          </button>
        )}

        <div className="toolbar-count">
          <strong>{total}</strong> ticket{total === 1 ? "" : "s"}
        </div>
      </div>

      {error && <div className="issues-error">{error}</div>}

      <div className="issues-table-wrapper">
        <table className="issues-table">
          <thead>
            <tr>
              <th width="80">#</th>
              <th>Summary</th>
              <th width="170">Assignee</th>
              <th width="130">Priority</th>
              <th width="130">Status</th>
              <th width="120">Created</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6}>
                  <div className="table-loading">
                    <Spinner />
                    <span>Loading tickets...</span>
                  </div>
                </td>
              </tr>
            )}

            {!loading && issues.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">
                    <IconClipboard className="empty-icon" />
                    <h3>No tickets found</h3>
                    <p>Try changing your filters or search.</p>
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              issues.map((issue) => {
                const status = metaFor(STATUS_META, issue.status);
                const priority = metaFor(PRIORITY_META, issue.priority);

                return (
                  <tr key={issue.id} onClick={() => onOpenTicket(issue.id)} className="issue-row">
                    <td>
                      <span className="issue-id">#{issue.id}</span>
                    </td>
                    <td>
                      <div className="issue-summary">
                        <div className="issue-title">{issue.title}</div>
                        {issue.description && (
                          <div className="issue-description">
                            {issue.description.length > 110
                              ? issue.description.substring(0, 110) + "..."
                              : issue.description}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="assignee-cell">
                        <span className="assignee-avatar">
                          {issue.assignee_id ? userName(issue.assignee_id).charAt(0).toUpperCase() : "?"}
                        </span>
                        <span className="assignee-name">
                          {issue.assignee_id ? userName(issue.assignee_id) : "Unassigned"}
                        </span>
                      </div>
                    </td>
                    <td>
                      <Tag text={priority.label} color={priority.color} />
                    </td>
                    <td>
                      <Tag text={status.label} color={status.color} />
                    </td>
                    <td>
                      <span className="issue-created">{formatDate(issue.created_at)}</span>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <div className="issues-footer">
        <div>
          {!loading && issues.length > 0 ? (
            <>
              Showing <strong>{issues.length}</strong> of <strong>{total}</strong> tickets
            </>
          ) : (
            <span>&nbsp;</span>
          )}
        </div>
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ISSUE DETAIL VIEW (full page, not a modal)
============================================================ */

function IssueDetailView({ issueId, user, users, onBack, userName, groupName }) {
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingField, setSavingField] = useState(null);

  // Inline-edit state (description, status, priority, assignee_id, due_date, estimated_hours, actual_hours)
  const [editingField, setEditingField] = useState(null);
  const [fieldDraft, setFieldDraft] = useState("");

  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  const [attachments, setAttachments] = useState([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const commentInputRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    setCommentsLoading(true);
    setActivitiesLoading(true);
    setAttachmentsLoading(true);

    getIssue(issueId)
      .then((res) => setIssue(res.data))
      .catch(() => setError("Couldn't load ticket"))
      .finally(() => setLoading(false));

    getComments(issueId)
      .then((res) => setComments(res.data))
      .catch(() => {})
      .finally(() => setCommentsLoading(false));

    getActivities(issueId)
      .then((res) => setActivities(res.data))
      .catch(() => {})
      .finally(() => setActivitiesLoading(false));

    getAttachments(issueId)
      .then((res) => setAttachments(res.data))
      .catch(() => {})
      .finally(() => setAttachmentsLoading(false));
  }, [issueId]);

  async function handleFieldChange(field, value) {
    setSavingField(field);
    try {
      const res = await updateIssue(issueId, { [field]: value });
      setIssue(res.data);
      try {
        const activitiesRes = await getActivities(issueId);
        setActivities(activitiesRes.data);
      } catch (e) {
        // non-fatal
      }
      return true;
    } catch (err) {
      alert(`Couldn't update ${prettifyField(field)}.`);
      return false;
    } finally {
      setSavingField(null);
    }
  }

  function startEdit(field, currentValue) {
    setEditingField(field);
    setFieldDraft(currentValue == null ? "" : String(currentValue));
  }

  function cancelFieldEdit() {
    setEditingField(null);
    setFieldDraft("");
  }

  async function saveFieldEdit(field) {
    let value = fieldDraft;
    if (field === "assignee_id") value = value ? Number(value) : null;
    if (field === "estimated_hours" || field === "actual_hours") {
      value = value === "" ? null : Number(value);
    }
    if (field === "description") value = value.trim();
    if (field === "due_date") value = value === "" ? null : value;

    const ok = await handleFieldChange(field, value);
    if (ok) {
      setEditingField(null);
      setFieldDraft("");
    }
  }

  async function handlePostComment() {
    if (!newComment.trim() || !user?.id) return;
    setPostingComment(true);
    try {
      const res = await createComment(issueId, { user_id: user.id, comment: newComment.trim() });
      setComments((prev) => [...prev, res.data]);
      setNewComment("");
    } catch (err) {
      alert("Couldn't post comment. Please try again.");
    } finally {
      setPostingComment(false);
    }
  }

  async function saveCommentEdit(commentId) {
    if (!editText.trim()) return;
    setSavingEdit(true);
    try {
      const res = await updateComment(commentId, { comment: editText.trim() });
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.data : c)));
      setEditingCommentId(null);
      setEditText("");
    } catch (err) {
      alert("Couldn't save the edit. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      await deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      alert("Couldn't delete comment. Please try again.");
    }
  }

  async function handleFileSelected(e) {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setUploading(true);
    try {
      await uploadAttachment(issueId, file, user.id);
      const res = await getAttachments(issueId);
      setAttachments(res.data);
      try {
        const activitiesRes = await getActivities(issueId);
        setActivities(activitiesRes.data);
      } catch (e) {
        // non-fatal
      }
    } catch (err) {
      alert("Couldn't upload attachment.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDeleteAttachment(attachmentId) {
    try {
      await deleteAttachment(attachmentId);
      setAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
    } catch (err) {
      alert("Couldn't delete attachment.");
    }
  }

  function describeValue(fieldName, value) {
    if (value == null || value === "") return "—";
    const field = (fieldName || "").toLowerCase();
    if (field === "status") return metaFor(STATUS_META, value).label;
    if (field === "priority") return metaFor(PRIORITY_META, value).label;
    if (field === "assignee_id") return userName(Number(value));
    return value;
  }

  if (loading) {
    return (
      <div className="issue-detail-page">
        <div className="detail-loading-state">
          <Spinner />
          <span>Loading ticket...</span>
        </div>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="issue-detail-page">
        <div className="issue-detail-header">
          <button className="back-btn" onClick={onBack}>
            <IconArrowLeft /> Back to tickets
          </button>
        </div>
        <div className="detail-error-state">{error || "Ticket not found"}</div>
      </div>
    );
  }

  const timeline = [
    ...comments.map((c) => ({ type: "comment", time: c.created_at, data: c })),
    ...activities.map((a) => ({ type: "activity", time: a.created_at, data: a })),
  ].sort((a, b) => new Date(a.time) - new Date(b.time));

  const timelineLoading = commentsLoading || activitiesLoading;
  const commentsCount = comments.length;
  const changesCount = activities.length;
  const userList = users || [];

  return (
    <div className="issue-detail-page">
      <div className="issue-detail-header">
        <button className="back-btn" onClick={onBack}>
          <IconArrowLeft /> Back to tickets
        </button>
        <div className="issues-breadcrumb detail-breadcrumb">
          <span>Dashboard</span>
          <span className="breadcrumb-sep">/</span>
          <span>Groups</span>
          {groupName && (
            <>
              <span className="breadcrumb-sep">/</span>
              <span>{groupName}</span>
            </>
          )}
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-current">#{issue.id}</span>
        </div>
      </div>

      <div className="issue-title-row">
        <div>
          <div className="issue-key">ISSUE #{issue.id}</div>
          <h2>{issue.title}</h2>
          <div className="issue-header-subtitle">
            Created {formatTime(issue.created_at)}
            {issue.updated_at && issue.updated_at !== issue.created_at && (
              <> · Updated {timeAgo(issue.updated_at)}</>
            )}
          </div>
        </div>
        <div className="issue-title-row-tags">
          <Tag text={metaFor(STATUS_META, issue.status).label} color={metaFor(STATUS_META, issue.status).color} />
          <Tag text={metaFor(PRIORITY_META, issue.priority).label} color={metaFor(PRIORITY_META, issue.priority).color} />
        </div>
      </div>

      <div className="issue-detail-body">
        <div className="issue-main-column">
          {/* Description — editable */}
          <section className="issue-card">
            <div className="card-header">
              <h3>Description</h3>
              {editingField !== "description" && (
                <button
                  className="card-edit-btn"
                  onClick={() => startEdit("description", issue.description || "")}
                >
                  <IconPencil /> Edit
                </button>
              )}
            </div>
            <div className="card-body">
              {editingField === "description" ? (
                <div className="field-edit-block">
                  <textarea
                    autoFocus
                    className="comment-form-textarea"
                    rows={6}
                    value={fieldDraft}
                    onChange={(e) => setFieldDraft(e.target.value)}
                    placeholder="Describe the ticket..."
                  />
                  <div className="field-edit-actions">
                    <button
                      className="comment-form-button primary"
                      onClick={() => saveFieldEdit("description")}
                      disabled={savingField === "description"}
                    >
                      Save
                    </button>
                    <button className="comment-form-button secondary" onClick={cancelFieldEdit}>
                      Cancel
                    </button>
                    {savingField === "description" && <InlineStatus text="Saving..." />}
                  </div>
                </div>
              ) : issue.description ? (
                <div className="issue-description-text">{issue.description}</div>
              ) : (
                <div className="empty-block">
                  No description has been added.{" "}
                  <button
                    className="empty-block-link"
                    onClick={() => startEdit("description", "")}
                  >
                    Add one
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Attachments */}
          <section className="issue-card">
            <div className="card-header attachments-header">
              <h3>
                Attachments
                {attachments.length > 0 && <span className="count-badge">{attachments.length}</span>}
              </h3>
              <label className="upload-btn" style={{ cursor: uploading ? "default" : "pointer" }}>
                <IconPlus /> {uploading ? "Uploading..." : "Upload"}
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileSelected}
                  disabled={uploading}
                  hidden
                />
              </label>
            </div>

            {attachmentsLoading && (
              <div className="card-body">
                <InlineStatus text="Loading attachments..." />
              </div>
            )}
            {!attachmentsLoading && attachments.length === 0 && (
              <div className="card-body">
                <p style={{ margin: 0, fontSize: "13px", color: "#8a8a8a" }}>No attachments yet.</p>
              </div>
            )}

            <div className="modal-attachments">
              {attachments.map((a) => {
                const isImage =
                  a.file_type?.startsWith("image/") || /\.(png|jpg|jpeg|gif|webp)$/i.test(a.file_name);
                const downloadUrl = `http://localhost:8000/attachments/${a.id}/download`;

                return (
                  <div key={a.id} className="attachment-row">
                    <div className="attachment-icon">
                      {isImage ? <IconImage /> : <IconFile />}
                    </div>
                    <div className="attachment-details">
                      <a className="attachment-file" href={downloadUrl} target="_blank" rel="noreferrer">{a.file_name}</a>
                      <div className="attachment-meta">
                        <span>{a.uploaded_by_name || `User #${a.uploaded_by}`}</span>
                        <span>•</span>
                        <span>{formatTime(a.created_at)}</span>
                      </div>
                    </div>
                    <div className="attachment-actions">
                      <a className="attachment-link" href={downloadUrl} target="_blank" rel="noreferrer"><IconDownload /> Download</a>
                      {a.uploaded_by === user?.id && (
                        <button
                          className="attachment-delete-btn"
                          onClick={() => handleDeleteAttachment(a.id)}
                        >
                          <IconTrash /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Activity Timeline */}
          <section className="issue-card">
            <div className="card-header">
              <div>
                <h3>Activity</h3>
                <div className="activity-summary">
                  {commentsCount} comments • {changesCount} changes
                </div>
              </div>
            </div>

            {timelineLoading && (
              <div className="card-body">
                <InlineStatus text="Loading activity..." />
              </div>
            )}
            {!timelineLoading && timeline.length === 0 && (
              <div className="card-body">
                <p style={{ color: "#8a8a8a", fontSize: "13px", margin: 0 }}>
                  No activity yet — be the first to add a comment.
                </p>
              </div>
            )}

            <div className="activity-timeline">
              {timeline.map((entry) => {
                if (entry.type === "activity") {
                  const a = entry.data;
                  return (
                    <div key={`activity-${a.id}`} className="activity-item">
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <div className="timeline-title">
                          <strong>{userName(a.user_id)}</strong> changed{" "}
                          <strong>{prettifyField(a.field_name)}</strong>
                        </div>
                        {a.field_name && (
                          <div className="timeline-change">
                            <span>{describeValue(a.field_name, a.old_value)}</span>
                            <span className="arrow">→</span>
                            <span>{describeValue(a.field_name, a.new_value)}</span>
                          </div>
                        )}
                        <div className="timeline-date">{formatTime(a.created_at)}</div>
                      </div>
                    </div>
                  );
                }

                const c = entry.data;
                const isEditing = editingCommentId === c.id;

                return (
                  <div key={`comment-${c.id}`} className="activity-item">
                    <div className="timeline-avatar">
                      {userName(c.user_id)?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="timeline-content">
                      <div className="comment-header">
                        <strong className="comment-author">
                          <IconMessage /> {userName(c.user_id)}
                        </strong>
                        <span className="timeline-date">
                          {formatTime(c.created_at)}
                          {c.updated_at && c.updated_at !== c.created_at ? " (edited)" : ""}
                        </span>
                      </div>

                      {isEditing ? (
                        <div>
                          <textarea
                            autoFocus
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={2}
                            className="comment-form-textarea"
                            style={{ marginBottom: "8px" }}
                          />
                          <div className="comment-form-actions" style={{ gap: "8px" }}>
                            <button
                              onClick={() => saveCommentEdit(c.id)}
                              disabled={savingEdit}
                              className="comment-form-button primary"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => {
                                setEditingCommentId(null);
                                setEditText("");
                              }}
                              className="comment-form-button secondary"
                            >
                              Cancel
                            </button>
                            {savingEdit && <InlineStatus text="Saving..." />}
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="comment-body">{c.comment}</div>
                          <div className="comment-actions">
                            {c.user_id === user?.id && (
                              <>
                                <button
                                  className="timeline-entry-action"
                                  onClick={() => {
                                    setEditingCommentId(c.id);
                                    setEditText(c.comment);
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  className="timeline-entry-action delete"
                                  onClick={() => handleDeleteComment(c.id)}
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Comment Form + bottom-left quick actions */}
          <section className="issue-card">
            <div className="card-header">
              <h3>Add Comment</h3>
            </div>
            <div className="comment-editor">
              <div className="quick-actions-row">
                <div className="quick-action">
                  <label>Status</label>
                  <select
                    value={issue.status}
                    onChange={(e) => handleFieldChange("status", e.target.value)}
                    disabled={savingField === "status"}
                  >
                    {Object.entries(STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="quick-action">
                  <label>Assignee</label>
                  <select
                    value={issue.assignee_id || ""}
                    onChange={(e) =>
                      handleFieldChange("assignee_id", e.target.value ? Number(e.target.value) : null)
                    }
                    disabled={savingField === "assignee_id"}
                  >
                    <option value="">Unassigned</option>
                    {userList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {userName(u.id)}
                      </option>
                    ))}
                  </select>
                </div>

                {(savingField === "status" || savingField === "assignee_id") && (
                  <InlineStatus text="Updating..." />
                )}
              </div>

              <textarea
                ref={commentInputRef}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write your comment..."
                rows={6}
                className="comment-editor-input"
              />
              <div className="comment-editor-footer">
                <div>{postingComment && <InlineStatus text="Posting..." />}</div>
                <button
                  className="primary-btn"
                  onClick={handlePostComment}
                  disabled={postingComment || !newComment.trim()}
                >
                  Post Comment
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar — single-row label/value, inline editable fields */}
        <div className="issue-sidebar">
          <section className="sidebar-card">
            <h4>Details</h4>

            {/* Status — editable */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Status</span>
              {editingField === "status" ? (
                <div className="sidebar-row-edit">
                  <select
                    autoFocus
                    value={fieldDraft}
                    onChange={(e) => setFieldDraft(e.target.value)}
                  >
                    {Object.entries(STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <button
                    className="row-icon-btn confirm"
                    onClick={() => saveFieldEdit("status")}
                    disabled={savingField === "status"}
                  >
                    <IconCheck />
                  </button>
                  <button className="row-icon-btn" onClick={cancelFieldEdit}>
                    <IconX />
                  </button>
                </div>
              ) : (
                <span className="sidebar-row-value editable">
                  <Tag text={metaFor(STATUS_META, issue.status).label} color={metaFor(STATUS_META, issue.status).color} />
                  <button
                    className="row-icon-btn"
                    onClick={() => startEdit("status", issue.status)}
                    aria-label="Change status"
                  >
                    <IconPencil />
                  </button>
                </span>
              )}
            </div>

            {/* Priority — editable */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Priority</span>
              {editingField === "priority" ? (
                <div className="sidebar-row-edit">
                  <select
                    autoFocus
                    value={fieldDraft}
                    onChange={(e) => setFieldDraft(e.target.value)}
                  >
                    {Object.entries(PRIORITY_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <button
                    className="row-icon-btn confirm"
                    onClick={() => saveFieldEdit("priority")}
                    disabled={savingField === "priority"}
                  >
                    <IconCheck />
                  </button>
                  <button className="row-icon-btn" onClick={cancelFieldEdit}>
                    <IconX />
                  </button>
                </div>
              ) : (
                <span className="sidebar-row-value editable">
                  <Tag text={metaFor(PRIORITY_META, issue.priority).label} color={metaFor(PRIORITY_META, issue.priority).color} />
                  <button
                    className="row-icon-btn"
                    onClick={() => startEdit("priority", issue.priority)}
                    aria-label="Change priority"
                  >
                    <IconPencil />
                  </button>
                </span>
              )}
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Reporter</span>
              <span className="sidebar-row-value">{userName(issue.reporter_id)}</span>
            </div>

            {/* Assignee — editable */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Assignee</span>
              {editingField === "assignee_id" ? (
                <div className="sidebar-row-edit">
                  <select
                    autoFocus
                    value={fieldDraft}
                    onChange={(e) => setFieldDraft(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {userList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {userName(u.id)}
                      </option>
                    ))}
                  </select>
                  <button
                    className="row-icon-btn confirm"
                    onClick={() => saveFieldEdit("assignee_id")}
                    disabled={savingField === "assignee_id"}
                  >
                    <IconCheck />
                  </button>
                  <button className="row-icon-btn" onClick={cancelFieldEdit}>
                    <IconX />
                  </button>
                </div>
              ) : (
                <span className="sidebar-row-value editable">
                  {issue.assignee_id ? userName(issue.assignee_id) : "Unassigned"}
                  <button
                    className="row-icon-btn"
                    onClick={() => startEdit("assignee_id", issue.assignee_id || "")}
                    aria-label="Change assignee"
                  >
                    <IconPencil />
                  </button>
                </span>
              )}
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Group</span>
              <span className="sidebar-row-value">
                {groupName || (issue.group_id ? `Group #${issue.group_id}` : "—")}
              </span>
            </div>

            {/* Due date — editable */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Due Date</span>
              {editingField === "due_date" ? (
                <div className="sidebar-row-edit">
                  <input
                    autoFocus
                    type="date"
                    value={fieldDraft ? fieldDraft.substring(0, 10) : ""}
                    onChange={(e) => setFieldDraft(e.target.value)}
                  />
                  <button
                    className="row-icon-btn confirm"
                    onClick={() => saveFieldEdit("due_date")}
                    disabled={savingField === "due_date"}
                  >
                    <IconCheck />
                  </button>
                  <button className="row-icon-btn" onClick={cancelFieldEdit}>
                    <IconX />
                  </button>
                </div>
              ) : (
                <span className="sidebar-row-value editable">
                  {issue.due_date ? formatTime(issue.due_date) : "—"}
                  <button
                    className="row-icon-btn"
                    onClick={() => startEdit("due_date", issue.due_date || "")}
                    aria-label="Change due date"
                  >
                    <IconPencil />
                  </button>
                </span>
              )}
            </div>

            {/* Estimated hours — editable */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Estimated</span>
              {editingField === "estimated_hours" ? (
                <div className="sidebar-row-edit">
                  <input
                    autoFocus
                    type="number"
                    min="0"
                    step="0.5"
                    value={fieldDraft}
                    onChange={(e) => setFieldDraft(e.target.value)}
                    style={{ width: "64px" }}
                  />
                  <button
                    className="row-icon-btn confirm"
                    onClick={() => saveFieldEdit("estimated_hours")}
                    disabled={savingField === "estimated_hours"}
                  >
                    <IconCheck />
                  </button>
                  <button className="row-icon-btn" onClick={cancelFieldEdit}>
                    <IconX />
                  </button>
                </div>
              ) : (
                <span className="sidebar-row-value editable">
                  {issue.estimated_hours ? `${issue.estimated_hours} hrs` : "—"}
                  <button
                    className="row-icon-btn"
                    onClick={() => startEdit("estimated_hours", issue.estimated_hours || "")}
                    aria-label="Change estimated hours"
                  >
                    <IconPencil />
                  </button>
                </span>
              )}
            </div>

            {/* Actual hours — editable */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Actual</span>
              {editingField === "actual_hours" ? (
                <div className="sidebar-row-edit">
                  <input
                    autoFocus
                    type="number"
                    min="0"
                    step="0.5"
                    value={fieldDraft}
                    onChange={(e) => setFieldDraft(e.target.value)}
                    style={{ width: "64px" }}
                  />
                  <button
                    className="row-icon-btn confirm"
                    onClick={() => saveFieldEdit("actual_hours")}
                    disabled={savingField === "actual_hours"}
                  >
                    <IconCheck />
                  </button>
                  <button className="row-icon-btn" onClick={cancelFieldEdit}>
                    <IconX />
                  </button>
                </div>
              ) : (
                <span className="sidebar-row-value editable">
                  {issue.actual_hours ? `${issue.actual_hours} hrs` : "—"}
                  <button
                    className="row-icon-btn"
                    onClick={() => startEdit("actual_hours", issue.actual_hours || "")}
                    aria-label="Change actual hours"
                  >
                    <IconPencil />
                  </button>
                </span>
              )}
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Created</span>
              <span className="sidebar-row-value" title={formatTime(issue.created_at)}>
                {formatTime(issue.created_at)}
              </span>
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Last Updated</span>
              <span className="sidebar-row-value" title={formatTime(issue.updated_at)}>
                {issue.updated_at ? timeAgo(issue.updated_at) : "—"}
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ROOT COMPONENT
============================================================ */

function MyGroupIssues() {
  const { user } = useAuth();

  const [view, setView] = useState("list");
  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [usersById, setUsersById] = useState({});
  const [usersList, setUsersList] = useState([]);
  const [groupName, setGroupName] = useState(null);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [availableGroups, setAvailableGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(user?.group_id || null);
  const [membershipLoading, setMembershipLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getUsers()
      .then((res) => {
        if (cancelled) return;
        const list = res.data || [];
        const map = {};
        list.forEach((u) => {
          map[u.id] = u;
        });
        setUsersById(map);
        setUsersList(list);
      })
      .catch(() => {
        // non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setAvailableGroups([]);
      setSelectedGroupId(null);
      setMembershipLoading(false);
      return;
    }

    let cancelled = false;
    setMembershipLoading(true);

    getGroups()
      .then(async (res) => {
        const allGroups = Array.isArray(res.data) ? res.data : res.data?.items || [];
        const memberGroups = [];

        for (const group of allGroups) {
          try {
            const membersRes = await getMembers(group.id);
            const members = membersRes.data || [];
            const isMember = members.some((member) => String(member.user_id) === String(user.id));
            if (isMember) {
              memberGroups.push({ ...group, memberCount: members.length });
            }
          } catch {
            // non-fatal
          }
        }

        if (!cancelled) {
          setAvailableGroups(memberGroups);
          setSelectedGroupId((prev) => {
            if (prev && memberGroups.some((group) => String(group.id) === String(prev))) {
              return prev;
            }
            return memberGroups.find((group) => String(group.id) === String(user?.group_id))?.id || memberGroups[0]?.id || null;
          });
        }
      })
      .catch(() => {
        if (!cancelled) setAvailableGroups([]);
      })
      .finally(() => {
        if (!cancelled) setMembershipLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.group_id]);

  useEffect(() => {
    if (!selectedGroupId) {
      setGroupName(null);
      return;
    }

    let cancelled = false;
    getGroup(selectedGroupId)
      .then((res) => {
        if (!cancelled) setGroupName(res.data?.name || null);
      })
      .catch(() => {
        if (!cancelled) setGroupName(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedGroupId]);

  function userName(id) {
    if (id == null) return "Unassigned";
    const u = usersById[id];
    return u?.name || u?.full_name || u?.username || `User #${id}`;
  }

  return (
    <div className="my-group-issues-root">
      <div style={{ marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Current workspace</div>
          <div style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>{groupName || "Choose a group"}</div>
        </div>
        {membershipLoading ? (
          <span style={{ fontSize: "13px", color: "#64748b" }}>Loading your groups…</span>
        ) : availableGroups.length > 1 ? (
          <select
            value={selectedGroupId || ""}
            onChange={(e) => setSelectedGroupId(e.target.value || null)}
            style={{ padding: "8px 10px", borderRadius: "8px", border: "1px solid #d1d5db", minWidth: "220px", fontSize: "13px" }}
          >
            {availableGroups.map((group) => (
              <option key={group.id} value={group.id}>{group.name}</option>
            ))}
          </select>
        ) : availableGroups.length === 1 ? (
          <span style={{ fontSize: "13px", color: "#64748b" }}>{availableGroups[0].name}</span>
        ) : (
          <span style={{ fontSize: "13px", color: "#64748b" }}>Create a group to see it here</span>
        )}
      </div>

      {view === "detail" && selectedIssueId != null ? (
        <IssueDetailView
          issueId={selectedIssueId}
          user={user}
          users={usersList}
          onBack={() => setView("list")}
          userName={userName}
          groupName={groupName}
        />
      ) : (
        <IssueListView
          groupId={selectedGroupId}
          userName={userName}
          groupName={groupName}
          onOpenTicket={(id) => {
            setSelectedIssueId(id);
            setView("detail");
          }}
          onCreateGroup={() => setShowCreateGroup(true)}
        />
      )}

      <CreateGroupDialog
        open={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
        onSuccess={(createdGroup) => {
          setShowCreateGroup(false);
          if (createdGroup?.id) {
            setSelectedGroupId(createdGroup.id);
          }
        }}
      />
    </div>
  );
}

export default MyGroupIssues;