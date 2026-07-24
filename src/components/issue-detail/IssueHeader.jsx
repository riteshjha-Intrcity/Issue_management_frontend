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

function Pill({ text, color }) {
  return (
    <span
      style={{
        background: color,
        color: "#fff",
        padding: "4px 10px",
        borderRadius: 5,
        fontSize: 12,
        fontWeight: 600,
        textTransform: "capitalize",
      }}
    >
      {text.replaceAll("_", " ")}
    </span>
  );
}

function Item({ label, value }) {
  return (
    <div>
      <div
        style={{
          color: "#6b7280",
          fontSize: 12,
          marginBottom: 4,
        }}
      >
        {label}
      </div>

      <div
        style={{
          fontWeight: 600,
          color: "#111827",
        }}
      >
        {value || "-"}
      </div>
    </div>
  );
}

function IssueHeader({
  issue,
  mode,
  onEdit,
}) {
  const isAdmin = mode === "admin";

  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 8,
        border: "1px solid #e5e7eb",
        padding: 24,
        marginBottom: 24,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 20,
        }}
      >
        <div>
          <div
            style={{
              color: "#2f7ddb",
              fontWeight: 700,
              fontSize: 15,
            }}
          >
            {issue.issue_key || `ISS-${issue.id}`}
          </div>

          <h2
            style={{
              marginTop: 8,
              marginBottom: 12,
              color: "#111827",
            }}
          >
            {issue.title}
          </h2>

          <div
            style={{
              display: "flex",
              gap: 10,
            }}
          >
            <Pill
              text={issue.status}
              color={
                statusColor[issue.status] || "#6b7280"
              }
            />

            <Pill
              text={issue.priority}
              color={
                priorityColor[issue.priority] ||
                "#6b7280"
              }
            />
          </div>
        </div>

        {isAdmin && (
          <button
            onClick={onEdit}
            style={{
              background: "#2563eb",
              color: "#fff",
              border: "none",
              padding: "10px 18px",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Edit Issue
          </button>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(180px,1fr))",
          gap: 20,
        }}
      >
        <Item
          label="Reporter"
          value={
            issue.reporter_name ||
            issue.reporter_id
          }
        />

        <Item
          label="Assignee"
          value={
            issue.assignee_name ||
            issue.assignee_id
          }
        />

        <Item
          label="Group"
          value={
            issue.group_name ||
            issue.group_id
          }
        />

        <Item
          label="Created"
          value={
            issue.created_at
              ? new Date(
                  issue.created_at
                ).toLocaleString()
              : "-"
          }
        />

        <Item
          label="Due Date"
          value={
            issue.due_date
              ? new Date(
                  issue.due_date
                ).toLocaleDateString()
              : "-"
          }
        />

        <Item
          label="Estimated Hours"
          value={issue.estimated_hours}
        />

        <Item
          label="Actual Hours"
          value={issue.actual_hours}
        />
      </div>
    </div>
  );
}

export default IssueHeader;