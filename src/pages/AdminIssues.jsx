import { useState } from "react";

const initialIssues = [
  { id: 1, issueId: "ADM-4001", title: "Server outage on payment gateway", status: "Open", priority: "High", reportedBy: "Rahul" },
  { id: 2, issueId: "ADM-4002", title: "Bulk delete not respecting permissions", status: "In Progress", priority: "High", reportedBy: "Priya" },
  { id: 3, issueId: "ADM-4003", title: "Old accounts not archived", status: "Open", priority: "Low", reportedBy: "Nandita" },
];

const statusColor = { Open: "#22c55e", "In Progress": "#f59e0b", Closed: "#6b7280" };
const priorityColor = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };

function Pill({ text, color }) {
  return (
    <span style={{
      display: "inline-block", fontSize: "0.72rem", fontWeight: 700, color: "#fff",
      background: color, padding: "0.2rem 0.6rem", borderRadius: "4px",
    }}>
      {text}
    </span>
  );
}

function AdminIssues() {
  const [searchTerm, setSearchTerm] = useState("");
  const issues = initialIssues;

  const filteredIssues = issues.filter((issue) =>
    issue.issueId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div style={{ marginBottom: "1rem" }}>
        <div style={{ fontSize: "0.85rem", color: "#6b7280", marginBottom: "0.2rem" }}>Dashboard / Admin Issues</div>
        <h2 style={{ margin: 0, color: "#1a56a3" }}>Admin Issues</h2>
        <p style={{ margin: "0.25rem 0 0", color: "#6b7280", fontSize: "0.9rem" }}>All issues across the system — visible to admins only</p>
      </div>

      <input
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search by Issue ID (e.g. ADM-4001)"
        style={{ width: "300px", padding: "0.5rem 0.8rem", borderRadius: "4px", border: "1px solid #d1d5db", marginBottom: "1rem", boxSizing: "border-box" }}
      />

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "6px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
          <thead>
            <tr style={{ background: "#f3f4f6", textAlign: "left" }}>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Issue ID</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Title</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Reported By</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Status</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Priority</th>
            </tr>
          </thead>
          <tbody>
            {filteredIssues.length === 0 && (
              <tr>
                <td colSpan={5} style={{ padding: "1.5rem", textAlign: "center", color: "#6b7280" }}>
                  No issues match that Issue ID.
                </td>
              </tr>
            )}
            {filteredIssues.map((issue) => (
              <tr key={issue.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                <td style={{ padding: "0.75rem 1rem", color: "#2f7ddb", fontWeight: 600 }}>{issue.issueId}</td>
                <td style={{ padding: "0.75rem 1rem", color: "#111827" }}>{issue.title}</td>
                <td style={{ padding: "0.75rem 1rem", color: "#374151" }}>{issue.reportedBy}</td>
                <td style={{ padding: "0.75rem 1rem" }}><Pill text={issue.status} color={statusColor[issue.status]} /></td>
                <td style={{ padding: "0.75rem 1rem" }}><Pill text={issue.priority} color={priorityColor[issue.priority]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminIssues;