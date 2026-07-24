import { useState, useEffect, useCallback } from "react";
import { getIssues } from "../services/issueService";
import { useNavigate } from "react-router-dom";

const statusColor = { open: "#22c55e", "in_progress": "#f59e0b", closed: "#6b7280" };
const priorityColor = { high: "#ef4444", medium: "#f59e0b", low: "#22c55e" };

function Pill({ text, color }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 10px",
        borderRadius: "5px",
        color: "#fff",
        background: color,
        fontWeight: 600,
        fontSize: "12px",
      }}
    >
      {text.replaceAll("_", " ")}
    </span>
  );
}

const filterStyle = {
    padding: "10px",
    border: "1px solid #ddd",
    borderRadius: "5px",
    minWidth: "170px",
};
const th = {
  padding: "14px 18px",
  textAlign: "left",
  fontWeight: 600,
  color: "#374151",
  fontSize: "14px",
};

const td = {
  padding: "14px 18px",
  color: "#374151",
  fontSize: "14px",
};

function AdminIssues() {
  const PAGE_SIZE = 15;

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
const [priorityFilter, setPriorityFilter] = useState("");
const navigate = useNavigate();

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await getIssues({
    page,
    size: PAGE_SIZE,
    search: searchTerm || undefined,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
    sort_by: "created_at",
    sort_order: "desc",
});

      setIssues(res.data.items);
      setTotal(res.data.total);
    } catch (err) {
      console.error(err);
      setError("Unable to load issues.");
    } finally {
      setLoading(false);
    }
  }, [
    page,
    searchTerm,
    statusFilter,
    priorityFilter,
]);
const openIssue = (id) => {
  navigate(`/dashboard/issues/${id}`);
};

  useEffect(() => {
    const timer = setTimeout(loadIssues, 300);

    return () => clearTimeout(timer);
  }, [loadIssues]);

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  return (
    <div>

      <div style={{ marginBottom: "1rem" }}>
        <div
          style={{
            fontSize: "0.85rem",
            color: "#6b7280",
            marginBottom: "0.2rem",
          }}
        >
          Dashboard / Admin Issues
        </div>

        <h2
          style={{
            margin: 0,
            color: "#1a56a3",
          }}
        >
          Admin Issues
        </h2>

        <p
          style={{
            margin: "0.25rem 0 0",
            color: "#6b7280",
            fontSize: "0.9rem",
          }}
        >
          All issues across the system
        </p>
      </div>

      <div
    style={{
        display: "flex",
        gap: "12px",
        marginBottom: "20px",
        flexWrap: "wrap",
    }}
>

    <input
        value={searchTerm}
        onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
        }}
        placeholder="Search Issues..."
        style={{
            width: "260px",
            padding: "10px",
            border: "1px solid #ddd",
            borderRadius: "5px",
        }}
    />

    <select
        value={statusFilter}
        onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
        }}
        style={filterStyle}
    >
        <option value="">All Status</option>

        <option value="open">
            Open
        </option>

        <option value="in_progress">
            In Progress
        </option>

        <option value="resolved">
            Resolved
        </option>

        <option value="closed">
            Closed
        </option>

    </select>

    <select
        value={priorityFilter}
        onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
        }}
        style={filterStyle}
    >
        <option value="">All Priority</option>

        <option value="critical">
            Critical
        </option>

        <option value="high">
            High
        </option>

        <option value="medium">
            Medium
        </option>

        <option value="low">
            Low
        </option>

    </select>

    <button
        onClick={() => {
            setSearchTerm("");
            setStatusFilter("");
            setPriorityFilter("");
            setPage(1);
        }}
        style={{
            padding: "10px 16px",
            border: "none",
            background: "#2563eb",
            color: "#fff",
            borderRadius: "5px",
            cursor: "pointer",
        }}
    >
        Reset
    </button>

</div>

      {loading && (
        <p>Loading issues...</p>
      )}

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      <div
  style={{
    background: "#fff",
    borderRadius: "8px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
    overflow: "hidden",
  }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
          }}
        >
          <thead>
  <tr
    style={{
      background: "#f8fafc",
      borderBottom: "1px solid #e5e7eb",
    }}
  >
    <th style={th}>Issue ID</th>
    <th style={th}>Title</th>
    <th style={th}>Group</th>
    <th style={th}>Reporter</th>
    <th style={th}>Assignee</th>
    <th style={th}>Priority</th>
    <th style={th}>Status</th>
    <th style={th}>Created</th>
  </tr>
</thead>

          <tbody>

            {!loading && issues.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  style={{
                    padding: "40px",
                    textAlign: "center",
                  }}
                >
                  No Issues Found
                </td>
              </tr>
            )}

            {issues.map((issue) => (
  <tr
    key={issue.id}
    onClick={() => openIssue(issue.id)}
    style={{
      borderTop: "1px solid #eee",
      cursor: "pointer",
      transition: "0.2s",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.background = "#f9fafb";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.background = "#fff";
    }}
  >
    <td
      style={{
        ...td,
        color: "#2563eb",
        fontWeight: 600,
      }}
    >
      {issue.issue_key || issue.issueId || `ISS-${issue.id}`}
    </td>

    <td style={td}>
      {issue.title}
    </td>

    <td style={td}>
      {issue.group_name || "-"}
    </td>

    <td style={td}>
      {issue.reporter_name || "-"}
    </td>

    <td style={td}>
      {issue.assignee_name || "-"}
    </td>

    <td style={td}>
      <Pill
        text={issue.priority}
        color={
          priorityColor[issue.priority] || "#888"
        }
      />
    </td>

    <td style={td}>
      <Pill
        text={issue.status}
        color={
          statusColor[issue.status] || "#888"
        }
      />
    </td>

    <td style={td}>
      {issue.created_at
        ? new Date(issue.created_at).toLocaleDateString()
        : "-"}
    </td>
  </tr>
))}

          </tbody>
        </table>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: "15px",
          marginTop: "20px",
          alignItems: "center",
        }}
      >
        <button
          disabled={page === 1}
          onClick={() =>
            setPage(page - 1)
          }
        >
          Previous
        </button>

        <span>
          Page {page} of {totalPages}
        </span>

        <button
          disabled={page === totalPages}
          onClick={() =>
            setPage(page + 1)
          }
        >
          Next
        </button>
      </div>

    </div>
  );
}

export default AdminIssues;