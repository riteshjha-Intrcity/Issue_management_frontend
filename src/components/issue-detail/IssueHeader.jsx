function IssueHeader({ issue, mode, onEdit }) {
  const isAdmin = mode === "admin";

  const getStatusClass = (status) => {
    const baseClass = "badge badge-status";
    return `${baseClass} ${status}`;
  };

  const getPriorityClass = (priority) => {
    const baseClass = "badge badge-priority";
    return `${baseClass} ${priority}`;
  };

  return (
    <div className="issue-header-card">
      {/* Issue Key and Title */}
      <div style={{ marginBottom: "24px" }}>
        <div className="issue-key">{issue.issue_key || `ISS-${issue.id}`}</div>
        <h1 className="issue-title">{issue.title}</h1>
        
        {/* Status and Priority Badges */}
        <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
          <span className={getStatusClass(issue.status)}>
            {issue.status.replaceAll("_", " ")}
          </span>
          <span className={getPriorityClass(issue.priority)}>
            {issue.priority}
          </span>
        </div>
      </div>

      {/* Meta Information Grid */}
      <div className="issue-meta-row">
        <div className="meta-item">
          <div className="meta-label">Reporter</div>
          <div className="meta-value">
            {issue.reporter_name || issue.reporter_id || "-"}
          </div>
        </div>

        <div className="meta-item">
          <div className="meta-label">Assignee</div>
          <div className="meta-value">
            {issue.assignee_name || issue.assignee_id || "Unassigned"}
          </div>
        </div>

        <div className="meta-item">
          <div className="meta-label">Group</div>
          <div className="meta-value">
            {issue.group_name || issue.group_id || "-"}
          </div>
        </div>

        <div className="meta-item">
          <div className="meta-label">Created</div>
          <div className="meta-value">
            {issue.created_at
              ? new Date(issue.created_at).toLocaleDateString()
              : "-"}
          </div>
        </div>

        <div className="meta-item">
          <div className="meta-label">Due Date</div>
          <div className="meta-value">
            {issue.due_date
              ? new Date(issue.due_date).toLocaleDateString()
              : "-"}
          </div>
        </div>

        <div className="meta-item">
          <div className="meta-label">Estimated Hours</div>
          <div className="meta-value">{issue.estimated_hours || "-"}</div>
        </div>
      </div>

      {/* Description */}
      {issue.description && (
        <div style={{ marginTop: "24px", paddingTop: "24px", borderTop: "1px solid var(--border-light)" }}>
          <h3 style={{ margin: "0 0 12px 0", fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
            Description
          </h3>
          <div className="description-text">{issue.description}</div>
        </div>
      )}

      {/* Edit Button */}
      {isAdmin && (
        <div style={{ marginTop: "24px", paddingTop: "24px", borderTop: "1px solid var(--border-light)" }}>
          <button onClick={onEdit} className="button button-primary">
            Edit Issue
          </button>
        </div>
      )}
    </div>
  );
}

export default IssueHeader;