function IssueSidebar({ issue, mode = "my", onEdit }) {
  const isAdmin = mode === "admin";

  const getStatusBadgeClass = (status) => {
    const baseClass = "badge badge-status";
    return `${baseClass} ${status}`;
  };

  const getPriorityBadgeClass = (priority) => {
    const baseClass = "badge badge-priority";
    return `${baseClass} ${priority}`;
  };

  const formatDate = (value, withTime = true) => {
    if (!value) return "-";
    try {
      return withTime
        ? new Date(value).toLocaleString()
        : new Date(value).toLocaleDateString();
    } catch {
      return "-";
    }
  };

  return (
    <div className="sidebar-card">
      <h3 className="sidebar-title">Details</h3>

      <div className="sidebar-row">
        <div className="sidebar-label">Status</div>
        <div>
          <span className={getStatusBadgeClass(issue.status)}>
            {issue.status.replaceAll("_", " ")}
          </span>
        </div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Priority</div>
        <div>
          <span className={getPriorityBadgeClass(issue.priority)}>
            {issue.priority}
          </span>
        </div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Reporter</div>
        <div className="sidebar-value">
          {issue.reporter_name || issue.reporter?.name || issue.reporter_id || "-"}
        </div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Assignee</div>
        <div className="sidebar-value">
          {issue.assignee_name || issue.assignee?.name || issue.assignee_id || "Unassigned"}
        </div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Group</div>
        <div className="sidebar-value">
          {issue.group_name || issue.group?.name || issue.group_id || "-"}
        </div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Created</div>
        <div className="sidebar-value">{formatDate(issue.created_at)}</div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Updated</div>
        <div className="sidebar-value">{formatDate(issue.updated_at)}</div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Due Date</div>
        <div className="sidebar-value">
          {issue.due_date ? new Date(issue.due_date).toLocaleDateString() : "-"}
        </div>
      </div>

      <div className="sidebar-row">
        <div className="sidebar-label">Estimated Hours</div>
        <div className="sidebar-value">{issue.estimated_hours ?? "-"}</div>
      </div>

      <div className="sidebar-row" style={{ borderBottom: "none" }}>
        <div className="sidebar-label">Actual Hours</div>
        <div className="sidebar-value">{issue.actual_hours ?? "-"}</div>
      </div>

      {isAdmin && (
        <div style={{ marginTop: "24px" }}>
          <button onClick={onEdit} className="button button-primary">
            Edit Issue
          </button>
        </div>
      )}
    </div>
  );
}

export default IssueSidebar;