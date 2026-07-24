import React from "react";

const statusColor = {
  open: "#22c55e",
  in_progress: "#f59e0b",
  resolved: "#3b82f6",
  closed: "#6b7280",
  reopened: "#8b5cf6",
};

const priorityColor = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#ef4444",
  critical: "#991b1b",
};

function Badge({ value, color }) {
  if (!value) return "-";

  return (
    <span
      style={{
        display: "inline-block",
        background: color || "#6b7280",
        color: "#fff",
        padding: "4px 10px",
        borderRadius: 6,
        fontSize: 12,
        fontWeight: 600,
        textTransform: "capitalize",
      }}
    >
      {String(value).replaceAll("_", " ")}
    </span>
  );
}

function Row({ label, children }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 12,
        padding: "14px 0",
        borderBottom: "1px solid #f1f5f9",
      }}
    >
      <div
        style={{
          minWidth: 110,
          color: "#6b7280",
          fontSize: 13,
          fontWeight: 500,
        }}
      >
        {label}
      </div>

      <div
        style={{
          flex: 1,
          textAlign: "right",
          wordBreak: "break-word",
          fontWeight: 500,
          color: "#111827",
        }}
      >
        {children || "-"}
      </div>
    </div>
  );
}

function formatDate(value, withTime = true) {
  if (!value) return "-";

  try {
    return new Date(value).toLocaleString();
  } catch {
    return "-";
  }
}

function formatOnlyDate(value) {
  if (!value) return "-";

  try {
    return new Date(value).toLocaleDateString();
  } catch {
    return "-";
  }
}

function IssueSidebar({
  issue,
  mode = "my",
  onEdit,
}) {
  const isAdmin = mode === "admin";

  return (
    <div
      style={{
        position: "sticky",
        top: 20,
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 10,
        padding: 20,
        boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
      }}
    >
      <h3
        style={{
          margin: 0,
          marginBottom: 20,
          borderBottom: "1px solid #e5e7eb",
          paddingBottom: 12,
        }}
      >
        Issue Details
      </h3>

      <Row label="Status">
        <Badge
          value={issue.status}
          color={statusColor[issue.status]}
        />
      </Row>

      <Row label="Priority">
        <Badge
          value={issue.priority}
          color={priorityColor[issue.priority]}
        />
      </Row>

      <Row label="Reporter">
        {issue.reporter_name ||
          issue.reporter?.name ||
          issue.reporter_id ||
          "-"}
      </Row>

      <Row label="Assignee">
        {issue.assignee_name ||
          issue.assignee?.name ||
          issue.assignee_id ||
          "Unassigned"}
      </Row>

      <Row label="Group">
        {issue.group_name ||
          issue.group?.name ||
          issue.group_id ||
          "-"}
      </Row>

      <Row label="Created">
        {formatDate(issue.created_at)}
      </Row>

      <Row label="Updated">
        {formatDate(issue.updated_at)}
      </Row>

      <Row label="Due Date">
        {formatOnlyDate(issue.due_date)}
      </Row>

      <Row label="Estimated Hours">
        {issue.estimated_hours ?? "-"}
      </Row>

      <Row label="Actual Hours">
        {issue.actual_hours ?? "-"}
      </Row>

      {isAdmin && (
        <button
          onClick={onEdit}
          style={{
            width: "100%",
            marginTop: 24,
            padding: "11px",
            border: "none",
            borderRadius: 8,
            background: "#2563eb",
            color: "#fff",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Edit Issue
        </button>
      )}
    </div>
  );
}

export default IssueSidebar;