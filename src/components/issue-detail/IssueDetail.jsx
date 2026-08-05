import { useState, useEffect, useRef } from "react";

import {
  getIssue,
  updateIssue,
} from "../../services/issueService";

import { getGroups } from "../../services/groupService";

import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
} from "../../services/commentService";

import { getActivities } from "../../services/activityService";

import {
  getAttachments,
  uploadAttachment,
  deleteAttachment,
} from "../../services/attachmentService";
import { ensureCrewUsersLoaded, createMemberLookup } from "../../utils/memberLookup";
import { useNavigate, useParams } from "react-router-dom";
import {
  IconArrowLeft,
  IconPencil,
  IconPlus,
  IconPhoto,
  IconFileText,
  IconDownload,
  IconTrash,
  IconMessageCircle,
  IconCheck,
  IconX,
} from "@tabler/icons-react";
import CrewUserPicker from "../shared/CrewUserPicker";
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

  return {
    label: key
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    color: "#9ca3af",
  };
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

  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString();
}

function timeAgo(iso) {
  if (!iso) return "—";

  const then = new Date(iso).getTime();

  if (Number.isNaN(then)) return "—";

  const diff = Date.now() - then;

  const mins = Math.floor(diff / 60000);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;

  const hrs = Math.floor(mins / 60);

  if (hrs < 24) return `${hrs}h ago`;

  const days = Math.floor(hrs / 24);

  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);

  if (months < 12) return `${months}mo ago`;

  return `${Math.floor(months / 12)}y ago`;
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

function Tag({ text, color }) {
  return (
    <span className="issue-tag" style={{ "--tag-color": color }}>
      <span className="issue-tag-dot" />
      <span>{text}</span>
    </span>
  );
}
function IssueDetail({ user, users = [], onBack, groupName }) {
  const navigate = useNavigate();
  const { id: issueId } = useParams();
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
  const [memberLookup, setMemberLookup] = useState(() => createMemberLookup());
  const [allUsers, setAllUsers] = useState(users || []);
  const [allGroups, setAllGroups] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const fileInputRef = useRef(null);
  const commentInputRef = useRef(null);
  const userName = (id) => memberLookup?.getDisplayName?.(id) || "Unassigned";

  useEffect(() => {
    setLoading(true);
    setCommentsLoading(true);
    setActivitiesLoading(true);
    setAttachmentsLoading(true);
    setUsersLoading(true);

    const loadMembers = async () => {
      try {
        const resolvedUsers = await ensureCrewUsersLoaded();
        const userList = Array.from(resolvedUsers.values());
        const lookup = createMemberLookup();
        lookup.setMembers(userList);
        setMemberLookup(lookup);
        setAllUsers(userList);
      } catch {
        setMemberLookup(createMemberLookup());
      } finally {
        setUsersLoading(false);
      }
    };

    const loadGroups = async () => {
      try {
        const res = await getGroups();
        const list = Array.isArray(res.data) ? res.data : (res.data?.items || []);
        setAllGroups(list);
      } catch (e) {
        setAllGroups([]);
      }
    };

    loadMembers();
    loadGroups();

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
          <button className="back-btn" onClick={onBack || (() => navigate(-1))}>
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
        <button className="back-btn" onClick={onBack || (() => navigate(-1))}>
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
                      {isImage ? <IconPhoto /> : <IconFileText/>}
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
                          <IconMessageCircle /> {userName(c.user_id)}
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
                  <CrewUserPicker
                    value={issue.assignee_id || null}
                    onChange={(id) => handleFieldChange("assignee_id", id ? Number(id) : null)}
                  />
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

            {/* Assignee — 1-click direct dropdown */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Assignee</span>
              <select
                value={issue.assignee_id || ""}
                onChange={(e) => handleFieldChange("assignee_id", e.target.value ? Number(e.target.value) : null)}
                disabled={savingField === "assignee_id"}
                style={{ flex: 1, padding: "4px 8px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
              >
                <option value="">Select (Unassigned)</option>
                {allUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {memberLookup?.getDisplayName?.(u.id) || u.name || u.full_name || u.username || `User #${u.id}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Group — 1-click direct dropdown */}
            <div className="sidebar-row">
              <span className="sidebar-row-label">Group</span>
              <select
                value={issue.group_id || ""}
                onChange={(e) => handleFieldChange("group_id", e.target.value ? Number(e.target.value) : null)}
                disabled={savingField === "group_id"}
                style={{ flex: 1, padding: "4px 8px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
              >
                <option value="">Select Group</option>
                {allGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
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
export default IssueDetail