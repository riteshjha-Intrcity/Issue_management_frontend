import { useState, useRef } from "react";
import { IconArrowLeft, IconPlus, IconPhoto, IconFileText, IconTrash } from "@tabler/icons-react";

const STATUS_META = {
  open: { label: "Open", color: "#2f8a4e" },
  in_progress: { label: "In Progress", color: "#b7791f" },
};

const PRIORITY_META = {
  critical: { label: "Critical", color: "#7a0d0d" },
  high: { label: "High", color: "#c0392b" },
  medium: { label: "Medium", color: "#b7791f" },
  low: { label: "Low", color: "#2f8a4e" },
};

// Reuses the same CSS classes as IssueDetail.jsx (issueDetail.css) so the
// create page looks identical to the real detail page, just editable and
// without Activity (nothing has happened yet — no issue id exists until save).
function CreateIssuePage({ user, users = [], memberLookup, usersLoading = false, onCancel, onCreated, createIssue }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("open");
  const [priority, setPriority] = useState("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [actualHours, setActualHours] = useState("");

  // Attachments picked before the issue exists are held locally and
  // uploaded right after creation succeeds (issueService.js has no
  // "attach to draft" endpoint, only attach-to-existing-issue).
  const [pendingFiles, setPendingFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  function handleFileSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFiles((prev) => [...prev, file]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removePendingFile(idx) {
    setPendingFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleCreate() {
    if (!title.trim()) {
      alert("Please enter a title for the issue.");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await createIssue({
        title: title.trim(),
        description,
        reporter_id: user?.id || null,
        assignee_id: assigneeId ? Number(assigneeId) : null,
        group_id: groupId ? Number(groupId) : null,
        status,
        priority,
        due_date: dueDate || null,
        estimated_hours: estimatedHours ? Number(estimatedHours) : null,
        actual_hours: actualHours ? Number(actualHours) : null,
      });
      // onCreated is responsible for: attaching pendingFiles (if any) via
      // uploadAttachment(newIssue.id, file, user.id), reloading the list,
      // and switching the view back to "list".
      onCreated(res.data, pendingFiles);
    } catch (err) {
      console.warn("Error creating issue:", err.message);
      setErrorMsg("Couldn't create the issue. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="issue-detail-page">
      <div className="issue-detail-header">
        <button className="back-btn" onClick={onCancel}>
          <IconArrowLeft /> Back to tickets
        </button>
      </div>

      <div className="issue-title-row">
        <div style={{ flex: 1 }}>
          <div className="issue-key">NEW ISSUE</div>
          <input
            autoFocus
            className="comment-form-textarea"
            style={{ fontSize: "20px", fontWeight: 700, padding: "6px 8px" }}
            placeholder="Issue title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="comment-form-button secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button className="comment-form-button primary" onClick={handleCreate} disabled={saving}>
            {saving ? "Creating..." : "Create issue"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="detail-error-state" style={{ marginBottom: "16px" }}>
          {errorMsg}
        </div>
      )}

      <div className="issue-detail-body">
        <div className="issue-main-column">
          {/* Description */}
          <section className="issue-card">
            <div className="card-header">
              <h3>Description</h3>
            </div>
            <div className="card-body">
              <textarea
                className="comment-form-textarea"
                rows={6}
                placeholder="Describe the issue..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </section>

          {/* Attachments (queued locally until create succeeds) */}
          <section className="issue-card">
            <div className="card-header attachments-header">
              <h3>
                Attachments
                {pendingFiles.length > 0 && <span className="count-badge">{pendingFiles.length}</span>}
              </h3>
              <label className="upload-btn" style={{ cursor: "pointer" }}>
                <IconPlus /> Attach
                <input ref={fileInputRef} type="file" onChange={handleFileSelected} hidden />
              </label>
            </div>

            {pendingFiles.length === 0 ? (
              <div className="card-body">
                <p style={{ margin: 0, fontSize: "13px", color: "#8a8a8a" }}>
                  No files attached yet. Files you add here will upload once the issue is created.
                </p>
              </div>
            ) : (
              <div className="modal-attachments">
                {pendingFiles.map((f, idx) => {
                  const isImage = f.type?.startsWith("image/");
                  return (
                    <div key={`${f.name}-${idx}`} className="attachment-row">
                      <div className="attachment-icon">{isImage ? <IconPhoto /> : <IconFileText />}</div>
                      <div className="attachment-details">
                        <span className="attachment-file">{f.name}</span>
                      </div>
                      <div className="attachment-actions">
                        <button className="attachment-delete-btn" onClick={() => removePendingFile(idx)}>
                          <IconTrash /> Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* No Activity section here on purpose — there's no history until the issue exists */}
        </div>

        {/* Sidebar — same fields as the real detail page, editable up front */}
        <div className="issue-sidebar">
          <section className="sidebar-card">
            <h4>Details</h4>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {Object.entries(STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Priority</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Reporter</span>
              <span className="sidebar-row-value">{user?.name || "You"}</span>
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Assignee</span>
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">Unassigned</option>
                {usersLoading ? (
                  <option value="" disabled>Loading members...</option>
                ) : users.length === 0 ? (
                  <option value="" disabled>No members available</option>
                ) : (
                  users.map((u) => (
                    <option key={u.id} value={u.id}>{memberLookup?.getDisplayName?.(u.id) || u.name || u.full_name || u.username || u.email || `User #${u.id}`}</option>
                  ))
                )}
              </select>
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Group</span>
              <input
                type="number"
                placeholder="Group ID"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                style={{ width: "90px" }}
              />
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Due Date</span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Estimated</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                style={{ width: "64px" }}
              />
            </div>

            <div className="sidebar-row">
              <span className="sidebar-row-label">Actual</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={actualHours}
                onChange={(e) => setActualHours(e.target.value)}
                style={{ width: "64px" }}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default CreateIssuePage;