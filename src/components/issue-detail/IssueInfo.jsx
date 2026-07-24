function Row({ label, value }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "12px 0",
        borderBottom: "1px solid #f1f5f9",
      }}
    >
      <span
        style={{
          color: "#6b7280",
          fontWeight: 500,
        }}
      >
        {label}
      </span>

      <span
        style={{
          color: "#111827",
          fontWeight: 600,
          textAlign: "right",
          maxWidth: "60%",
          wordBreak: "break-word",
        }}
      >
        {value || "-"}
      </span>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        marginBottom: 20,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "14px 18px",
          background: "#f9fafb",
          fontWeight: 700,
          color: "#1f2937",
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        {title}
      </div>

      <div
        style={{
          padding: "0 18px",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function IssueInfo({ issue }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "2fr 1fr",
        gap: 24,
        marginBottom: 24,
      }}
    >
      {/* Left Side */}

      <div>
        <Card title="Description">
          <div
            style={{
              padding: "16px 0",
              lineHeight: 1.7,
              whiteSpace: "pre-wrap",
            }}
          >
            {issue.description || "No description provided."}
          </div>
        </Card>
      </div>

      {/* Right Side */}

      <div>
        <Card title="Issue Details">
          <Row
            label="Reporter"
            value={issue.reporter_name || issue.reporter_id}
          />

          <Row
            label="Assignee"
            value={issue.assignee_name || issue.assignee_id}
          />

          <Row
            label="Group"
            value={issue.group_name || issue.group_id}
          />

          <Row
            label="Estimated Hours"
            value={issue.estimated_hours}
          />

          <Row
            label="Actual Hours"
            value={issue.actual_hours}
          />

          <Row
            label="Created"
            value={
              issue.created_at
                ? new Date(issue.created_at).toLocaleString()
                : "-"
            }
          />

          <Row
            label="Updated"
            value={
              issue.updated_at
                ? new Date(issue.updated_at).toLocaleString()
                : "-"
            }
          />

          <Row
            label="Due Date"
            value={
              issue.due_date
                ? new Date(issue.due_date).toLocaleDateString()
                : "-"
            }
          />
        </Card>
      </div>
    </div>
  );
}

export default IssueInfo;