import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { getIssues, getIssue, updateIssue } from "../services/issueService";
import { getComments, createComment, updateComment, deleteComment } from "../services/commentService";
import { getActivities } from "../services/activityService";
import { getGroup } from "../services/groupService";
import { getUsers } from "../services/userService";
import { getAttachments, uploadAttachment, deleteAttachment, downloadAttachment } from "../services/attachmentService";
import { useNavigate } from "react-router-dom";
// Full status/priority sets. Adjust if your IssueStatus / IssuePriority
// enum values in app/issues/model.py use different strings.
const STATUS_META = {
  open: { label: "Open", color: "#2f7ddb" },
  in_progress: { label: "In Progress", color: "#b7791f" },
  resolved: { label: "Resolved", color: "#2f8a4e" },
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
  const key = String(rawValue).toUpperCase();
  if (table[key]) return table[key];
  const label = key
    .toLowerCase()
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

function activityIcon(a) {
  const field = (a.field_name || "").toLowerCase();
  const action = (a.action || "").toLowerCase();
  if (field === "status") return "🔄";
  if (field === "priority") return "⚡";
  if (field === "assignee_id") return "👤";
  if (action.includes("attachment")) return "📎";
  if (action.includes("creat")) return "🆕";
  return "✏️";
}

// flat, Assembla-style label — no rounded pill, just colored text with a dot
function Tag({ text, color }) {
  return (
    <span style={{ color, fontWeight: 600, fontSize: "0.82rem" }}>
      &#9679; {text}
    </span>
  );
}

function Spinner() {
  return (
    <span
      style={{
        display: "inline-block",
        width: "11px",
        height: "11px",
        border: "2px solid #d9d9d9",
        borderTopColor: "#2f7ddb",
        borderRadius: "50%",
        animation: "mgi-spin 0.7s linear infinite",
      }}
    />
  );
}

function InlineStatus({ text }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.78rem", color: "#8a8a8a" }}>
      <Spinner /> {text}
    </span>
  );
}

function MetaItem({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: "0.72rem", color: "#8a8a8a", marginBottom: "0.15rem" }}>{label.toUpperCase()}</div>
      <div style={{ fontSize: "0.85rem", color: "#2b2b2b" }}>{value}</div>
    </div>
  );
}

const PAGE_SIZE = 15;

const pageWrap = { fontFamily: "Arial, Helvetica, sans-serif", color: "#2b2b2b" };
const linkBlue = { color: "#2f7ddb", textDecoration: "none", cursor: "pointer" };

/* ---------------------------------------------------------- */
/* Ticket list                                                 */
/* ---------------------------------------------------------- */

function IssueListView({ groupId, onOpenTicket, userName }) {
  const [issues, setIssues] = useState([]);
  const [total, setTotal] = useState(0);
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

  useEffect(() => {
    const t = setTimeout(fetchIssues, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchIssues]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div style={pageWrap}>
      <div style={{ marginBottom: "1rem" }}>
        <div style={{ fontSize: "0.8rem", color: "#8a8a8a", marginBottom: "0.2rem" }}>
          Dashboard / Tickets
        </div>
        <h2 style={{ margin: 0, color: "#1a1a1a", fontSize: "1.4rem" }}>My Group Tickets</h2>
        <p style={{ margin: "0.25rem 0 0", color: "#8a8a8a", fontSize: "0.85rem" }}>
          Visible to everyone in your group
        </p>
      </div>

      <div style={{ display: "flex", gap: "0.6rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search tickets..."
          style={{
            flex: "1 1 240px",
            padding: "0.45rem 0.7rem",
            border: "1px solid #cfcfcf",
            fontSize: "0.85rem",
            boxSizing: "border-box",
          }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: "0.45rem 0.6rem", border: "1px solid #cfcfcf", fontSize: "0.85rem" }}
        >
          <option value="">All statuses</option>
          {Object.keys(STATUS_META).map((k) => (
            <option key={k} value={k}>{STATUS_META[k].label}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          style={{ padding: "0.45rem 0.6rem", border: "1px solid #cfcfcf", fontSize: "0.85rem" }}
        >
          <option value="">All priorities</option>
          {Object.keys(PRIORITY_META).map((k) => (
            <option key={k} value={k}>{PRIORITY_META[k].label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div style={{ color: "#c0392b", fontSize: "0.85rem", marginBottom: "0.75rem" }}>{error}</div>
      )}

      <div style={{ border: "1px solid #d9d9d9" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f0f0f0", textAlign: "left" }}>
              <th style={{ padding: "0.6rem 0.8rem", borderBottom: "1px solid #d9d9d9", color: "#555" }}>#</th>
              <th style={{ padding: "0.6rem 0.8rem", borderBottom: "1px solid #d9d9d9", color: "#555" }}>Summary</th>
              <th style={{ padding: "0.6rem 0.8rem", borderBottom: "1px solid #d9d9d9", color: "#555" }}>Priority</th>
              <th style={{ padding: "0.6rem 0.8rem", borderBottom: "1px solid #d9d9d9", color: "#555" }}>Status</th>
              <th style={{ padding: "0.6rem 0.8rem", borderBottom: "1px solid #d9d9d9", color: "#555" }}>Assigned to</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} style={{ padding: "1.25rem", textAlign: "center", color: "#8a8a8a" }}>
                  Loading tickets...
                </td>
              </tr>
            )}
            {!loading && issues.length === 0 && (
              <tr>
                <td colSpan={5} style={{ padding: "1.25rem", textAlign: "center", color: "#8a8a8a" }}>
                  No tickets found.
                </td>
              </tr>
            )}
            {!loading &&
              issues.map((issue) => {
                const status = metaFor(STATUS_META, issue.status);
                const priority = metaFor(PRIORITY_META, issue.priority);
                return (
                  <tr
                    key={issue.id}
                    onClick={() => onOpenTicket(issue.id)}
                    style={{ borderBottom: "1px solid #ececec", cursor: "pointer" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#f7fbff")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ padding: "0.55rem 0.8rem", ...linkBlue, fontFamily: "monospace" }}>
                      #{issue.id}
                    </td>
                    <td style={{ padding: "0.55rem 0.8rem", ...linkBlue }}>{issue.title}</td>
                    <td style={{ padding: "0.55rem 0.8rem" }}>
                      <Tag text={priority.label} color={priority.color} />
                    </td>
                    <td style={{ padding: "0.55rem 0.8rem" }}>
                      <Tag text={status.label} color={status.color} />
                    </td>
                    <td style={{ padding: "0.55rem 0.8rem", color: "#444" }}>
                      {issue.assignee_id ? userName(issue.assignee_id) : "Unassigned"}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {!loading && issues.length > 0 && (
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "0.6rem", marginTop: "0.75rem" }}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            style={{ padding: "0.3rem 0.7rem", border: "1px solid #cfcfcf", background: "#fff", cursor: page <= 1 ? "not-allowed" : "pointer", opacity: page <= 1 ? 0.5 : 1 }}
          >
            Prev
          </button>
          <span style={{ fontSize: "0.8rem", color: "#8a8a8a" }}>Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            style={{ padding: "0.3rem 0.7rem", border: "1px solid #cfcfcf", background: "#fff", cursor: page >= totalPages ? "not-allowed" : "pointer", opacity: page >= totalPages ? 0.5 : 1 }}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- */
/* Ticket detail page                                          */
/* ---------------------------------------------------------- */

function IssueDetailView({ issueId, user, onBack, userName, groupName }) {
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingField, setSavingField] = useState(null); // "status" | "priority" | null

  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [replyingToId, setReplyingToId] = useState(null);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const commentInputRef = useRef(null);

  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  const [attachments, setAttachments] = useState([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getIssue(issueId);
      setIssue(res.data);
    } catch (err) {
      setError("Couldn't load this ticket.");
    } finally {
      setLoading(false);
    }
  }, [issueId]);

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    try {
      const res = await getComments(issueId);
      setComments(res.data);
    } catch (err) {
      // non-fatal, thread will just show empty
    } finally {
      setCommentsLoading(false);
    }
  }, [issueId]);

  const loadActivities = useCallback(async () => {
    setActivitiesLoading(true);
    try {
      const res = await getActivities(issueId);
      setActivities(res.data);
    } catch (err) {
      // non-fatal
    } finally {
      setActivitiesLoading(false);
    }
  }, [issueId]);

  const loadAttachments = useCallback(async () => {
    setAttachmentsLoading(true);
    try {
      const res = await getAttachments(issueId);
      setAttachments(res.data);
    } catch (err) {
      // non-fatal
    } finally {
      setAttachmentsLoading(false);
    }
  }, [issueId]);

  useEffect(() => {
    loadTicket();
    loadComments();
    loadActivities();
    loadAttachments();
  }, [loadTicket, loadComments, loadActivities, loadAttachments]);

  async function handleFieldChange(field, value) {
    setSavingField(field);
    try {
      const res = await updateIssue(issueId, { [field]: value });
      setIssue(res.data);
      loadActivities(); // pick up the new change-trail entry
    } catch (err) {
      alert(`Couldn't update ${field}.`);
    } finally {
      setSavingField(null);
    }
  }

  async function handlePostComment() {
    if (!newComment.trim() || !user?.id) return;
    setPostingComment(true);
    try {
      const res = await createComment(issueId, { user_id: user.id, comment: newComment.trim() });
      setComments((prev) => [...prev, res.data]);
      setNewComment("");
      setReplyingToId(null);
    } catch (err) {
      alert("Couldn't post comment. Please try again.");
    } finally {
      setPostingComment(false);
    }
  }

  function startReply(comment) {
    setReplyingToId(comment.id);
    setNewComment(`@${userName(comment.user_id)} `);
    commentInputRef.current?.focus();
  }

  function cancelReply() {
    setReplyingToId(null);
    setNewComment("");
  }

  function startEdit(comment) {
    setEditingCommentId(comment.id);
    setEditText(comment.comment);
  }

  function cancelEdit() {
    setEditingCommentId(null);
    setEditText("");
  }

  async function saveEdit(commentId) {
    if (!editText.trim()) return;
    setSavingEdit(true);
    try {
      const res = await updateComment(commentId, { comment: editText.trim() });
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.data : c)));
      cancelEdit();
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
      await loadAttachments();
      loadActivities(); // in case the backend logs an attachment event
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

  function formatTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString();
  }

  // resolves an activity's old/new value to something human-readable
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
      <div style={pageWrap}>
        <button onClick={onBack} style={{ ...linkBlue, background: "none", border: "none", fontSize: "0.85rem", marginBottom: "1rem", cursor: "pointer" }}>
          &larr; Back to tickets
        </button>
        <p style={{ color: "#8a8a8a" }}>Loading ticket...</p>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div style={pageWrap}>
        <button onClick={onBack} style={{ ...linkBlue, background: "none", border: "none", fontSize: "0.85rem", marginBottom: "1rem", cursor: "pointer" }}>
          &larr; Back to tickets
        </button>
        <p style={{ color: "#c0392b" }}>{error || "Ticket not found."}</p>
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

  return (
    <div style={pageWrap}>
      <button onClick={onBack} style={{ ...linkBlue, background: "none", border: "none", fontSize: "0.85rem", marginBottom: "1rem", cursor: "pointer", padding: 0 }}>
        &larr; Back to tickets
      </button>

      <div style={{ fontSize: "0.8rem", color: "#8a8a8a", fontFamily: "monospace" }}>
        #{issue.id}
      </div>
      <h2 style={{ margin: "0.2rem 0 0.5rem", color: "#1a1a1a", fontSize: "1.4rem" }}>{issue.title}</h2>

      <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        <select
          value={issue.status}
          onChange={(e) => handleFieldChange("status", e.target.value)}
          disabled={savingField === "status"}
          style={{ padding: "0.3rem 0.5rem", border: "1px solid #cfcfcf", fontSize: "0.85rem" }}
        >
          {Object.keys(STATUS_META).map((k) => (
            <option key={k} value={k}>{STATUS_META[k].label}</option>
          ))}
        </select>

        <select
          value={issue.priority}
          onChange={(e) => handleFieldChange("priority", e.target.value)}
          disabled={savingField === "priority"}
          style={{ padding: "0.3rem 0.5rem", border: "1px solid #cfcfcf", fontSize: "0.85rem" }}
        >
          {Object.keys(PRIORITY_META).map((k) => (
            <option key={k} value={k}>{PRIORITY_META[k].label}</option>
          ))}
        </select>

        {savingField && <InlineStatus text={`Updating ${prettifyField(savingField).toLowerCase()}...`} />}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.8rem 2rem", marginBottom: "1.25rem" }}>
        <MetaItem label="Reporter" value={userName(issue.reporter_id)} />
        <MetaItem label="Assignee" value={issue.assignee_id ? userName(issue.assignee_id) : "Unassigned"} />
        <MetaItem label="Group" value={groupName || (issue.group_id ? `Group #${issue.group_id}` : "—")} />
        {issue.due_date && <MetaItem label="Due Date" value={formatTime(issue.due_date)} />}
        {/* Created / Updated intentionally omitted: IssueResponse doesn't
            currently return created_at / updated_at for the issue itself.
            Add those fields to the schema (and populate from the model) to
            show them here. */}
      </div>

      <div style={{ border: "1px solid #d9d9d9", background: "#fafafa", padding: "0.9rem 1rem", marginBottom: "1.25rem" }}>
        <div style={{ fontSize: "0.75rem", color: "#8a8a8a", marginBottom: "0.4rem" }}>DESCRIPTION</div>
        <p style={{ margin: 0, fontSize: "0.88rem", whiteSpace: "pre-wrap", color: "#2b2b2b" }}>
          {issue.description || "No description provided."}
        </p>
      </div>

      <div style={{ border: "1px solid #d9d9d9", padding: "0.9rem 1rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
          <div style={{ fontSize: "0.75rem", color: "#8a8a8a" }}>
            📎 ATTACHMENTS {attachments.length > 0 && `(${attachments.length})`}
          </div>
          <label style={{ fontSize: "0.78rem", color: "#2f7ddb", cursor: uploading ? "default" : "pointer" }}>
            {uploading ? <InlineStatus text="Uploading..." /> : "+ Add file"}
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelected}
              disabled={uploading}
              style={{ display: "none" }}
            />
          </label>
        </div>
        {attachmentsLoading && <p style={{ color: "#8a8a8a", fontSize: "0.85rem", margin: 0 }}>Loading attachments...</p>}
        {!attachmentsLoading && attachments.length === 0 && (
          <p style={{ color: "#8a8a8a", fontSize: "0.85rem", margin: 0 }}>No attachments yet.</p>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          {attachments.map((a) => {
  const isImage =
    a.file_type?.startsWith("image/") ||
    /\.(png|jpg|jpeg|gif|webp)$/i.test(a.file_name);

  return (
    <div
      key={a.id}
      style={{
        border: "1px solid #ddd",
        borderRadius: "6px",
        padding: "10px",
        marginBottom: "12px",
      }}
    >
      {isImage ? (
        <>
          <img
            src={`http://localhost:8000/attachments/${a.id}/download`}
            alt={a.file_name}
            style={{
              maxWidth: "350px",
              maxHeight: "250px",
              borderRadius: "6px",
              display: "block",
              marginBottom: "8px",
              objectFit: "contain",
            }}
          />

          <a
            href={`http://localhost:8000/attachments/${a.id}/download`}
            target="_blank"
            rel="noreferrer"
            style={linkBlue}
          >
            {a.file_name}
          </a>
        </>
      ) : (
        <a
          href={`http://localhost:8000/attachments/${a.id}/download`}
          target="_blank"
          rel="noreferrer"
          style={linkBlue}
        >
          📎 {a.file_name}
        </a>
      )}

      {a.uploaded_by === user?.id && (
        <button
          onClick={() => handleDeleteAttachment(a.id)}
          style={{
            marginLeft: "10px",
            color: "red",
            border: "none",
            background: "transparent",
            cursor: "pointer",
          }}
        >
          Delete
        </button>
      )}
    </div>
  );
})}
        </div>
      </div>

      <h3 style={{ fontSize: "1rem", color: "#1a1a1a", borderBottom: "1px solid #d9d9d9", paddingBottom: "0.4rem", marginBottom: "0.2rem" }}>
        Activity ({commentsCount + changesCount})
      </h3>
      <div style={{ fontSize: "0.78rem", color: "#8a8a8a", marginBottom: "0.8rem" }}>
        {commentsCount} comment{commentsCount === 1 ? "" : "s"} &middot; {changesCount} change{changesCount === 1 ? "" : "s"}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", margin: "0 0 0.9rem" }}>
        {timelineLoading && <p style={{ color: "#8a8a8a", fontSize: "0.85rem" }}>Loading activity...</p>}
        {!timelineLoading && timeline.length === 0 && (
          <p style={{ color: "#8a8a8a", fontSize: "0.85rem" }}>No activity yet — be the first to add a comment.</p>
        )}

        {timeline.map((entry) => {
          if (entry.type === "activity") {
            const a = entry.data;
            return (
              <div
                key={`activity-${a.id}`}
                style={{ display: "flex", alignItems: "baseline", gap: "0.4rem", fontSize: "0.8rem", color: "#8a8a8a", padding: "0.15rem 0" }}
              >
                <span>{activityIcon(a)}</span>
                <span>
                  <strong style={{ color: "#4a4a4a" }}>{userName(a.user_id)}</strong>
                  {a.field_name ? (
                    <>
                      {" "}changed <strong style={{ color: "#4a4a4a" }}>{prettifyField(a.field_name)}</strong> from{" "}
                      <em>{describeValue(a.field_name, a.old_value)}</em> to{" "}
                      <em>{describeValue(a.field_name, a.new_value)}</em>
                    </>
                  ) : (
                    <> {a.action}</>
                  )}
                </span>
                <span style={{ marginLeft: "auto", fontSize: "0.72rem", color: "#b3b3b3" }}>{formatTime(a.time)}</span>
              </div>
            );
          }

          const c = entry.data;
          const isEditing = editingCommentId === c.id;
          return (
            <div key={`comment-${c.id}`} style={{ borderLeft: "3px solid #dbeafe", paddingLeft: "0.8rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.15rem" }}>
                <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "#1a1a1a" }}>
                  💬 {userName(c.user_id)}
                </span>
                <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>
                  {formatTime(c.created_at)}
                  {c.updated_at && c.updated_at !== c.created_at ? " (edited)" : ""}
                </span>
              </div>

              {isEditing ? (
                <div style={{ margin: "0.3rem 0" }}>
                  <textarea
                    autoFocus
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={2}
                    style={{ width: "100%", padding: "0.4rem 0.6rem", border: "1px solid #cfcfcf", fontSize: "0.85rem", boxSizing: "border-box", fontFamily: "inherit", resize: "vertical" }}
                  />
                  <div style={{ display: "flex", gap: "0.7rem", marginTop: "0.3rem", alignItems: "center" }}>
                    <button
                      onClick={() => saveEdit(c.id)}
                      disabled={savingEdit}
                      style={{ background: "#2f7ddb", color: "#fff", border: "none", padding: "0.3rem 0.8rem", fontSize: "0.78rem", cursor: "pointer" }}
                    >
                      Save
                    </button>
                    <button onClick={cancelEdit} style={{ background: "none", border: "none", color: "#8a8a8a", fontSize: "0.78rem", cursor: "pointer" }}>
                      Cancel
                    </button>
                    {savingEdit && <InlineStatus text="Saving..." />}
                  </div>
                </div>
              ) : (
                <>
                  <p style={{ margin: "0 0 0.3rem", fontSize: "0.85rem", color: "#2b2b2b" }}>{c.comment}</p>
                  <div style={{ display: "flex", gap: "0.7rem" }}>
                    <button onClick={() => startReply(c)} style={{ ...linkBlue, background: "none", border: "none", fontSize: "0.75rem", cursor: "pointer", padding: 0 }}>
                      Reply
                    </button>
                    {c.user_id === user?.id && (
                      <>
                        <button onClick={() => startEdit(c)} style={{ ...linkBlue, background: "none", border: "none", fontSize: "0.75rem", cursor: "pointer", padding: 0 }}>
                          Edit
                        </button>
                        <button onClick={() => handleDeleteComment(c.id)} style={{ color: "#c0392b", background: "none", border: "none", fontSize: "0.75rem", cursor: "pointer", padding: 0 }}>
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {replyingToId && (
        <div style={{ fontSize: "0.75rem", color: "#8a8a8a", marginBottom: "0.35rem", display: "flex", justifyContent: "space-between" }}>
          <span>Replying...</span>
          <button onClick={cancelReply} style={{ color: "#c0392b", background: "none", border: "none", fontSize: "0.75rem", cursor: "pointer", padding: 0 }}>
            Cancel
          </button>
        </div>
      )}

      <div style={{ display: "flex", gap: "0.5rem" }}>
        <textarea
          ref={commentInputRef}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          rows={3}
          style={{ flex: 1, padding: "0.5rem 0.7rem", border: "1px solid #cfcfcf", fontSize: "0.85rem", boxSizing: "border-box", fontFamily: "inherit", resize: "vertical" }}
        />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "0.7rem", marginTop: "0.5rem" }}>
        {postingComment && <InlineStatus text="Posting comment..." />}
        <button
          onClick={handlePostComment}
          disabled={postingComment}
          style={{ background: "#2f7ddb", color: "#fff", border: "none", padding: "0.5rem 1.1rem", fontSize: "0.85rem", cursor: "pointer" }}
        >
          Post Comment
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- */
/* Root component                                               */
/* ---------------------------------------------------------- */

function MyGroupIssues() {
  const { user } = useAuth();
  const groupId = user?.group_id;

  const [view, setView] = useState("list"); // "list" | "detail"
  const [selectedIssueId, setSelectedIssueId] = useState(null);

  const [usersById, setUsersById] = useState({});
  const [groupName, setGroupName] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getUsers()
      .then((res) => {
        if (cancelled) return;
        const map = {};
        (res.data || []).forEach((u) => {
          map[u.id] = u;
        });
        setUsersById(map);
      })
      .catch(() => {
        // non-fatal — falls back to "User #<id>" labels below
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!groupId) return;
    let cancelled = false;
    getGroup(groupId)
      .then((res) => {
        if (!cancelled) setGroupName(res.data?.name || null);
      })
      .catch(() => {
        // non-fatal — falls back to "Group #<id>"
      });
    return () => {
      cancelled = true;
    };
  }, [groupId]);

  function userName(id) {
    if (id == null) return "Unassigned";
    const u = usersById[id];
    return u?.name || u?.full_name || u?.username || `User #${id}`;
  }

  return (
    <>
      <style>{`@keyframes mgi-spin { to { transform: rotate(360deg); } }`}</style>
      {view === "detail" && selectedIssueId != null ? (
        <IssueDetailView
          issueId={selectedIssueId}
          user={user}
          onBack={() => setView("list")}
          userName={userName}
          groupName={groupName}
        />
      ) : (
        <IssueListView
          groupId={groupId}
          userName={userName}
          onOpenTicket={(id) => {
            setSelectedIssueId(id);
            setView("detail");
          }}
        />
      )}
    </>
  );
}

export default MyGroupIssues;