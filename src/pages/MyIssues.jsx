import { useState } from "react";

const initialIssues = [
  { id: 1, issueId: "ISSUE-1001", title: "Login page throws 500 on wrong password", status: "Open", priority: "High" },
  { id: 2, issueId: "ISSUE-1002", title: "Dashboard sidebar overlaps on mobile", status: "In Progress", priority: "Medium" },
  { id: 3, issueId: "ISSUE-1003", title: "Export button missing on reports page", status: "Open", priority: "Low" },
];

const statusColor = { Open: "#22c55e", "In Progress": "#f59e0b", Closed: "#6b7280" };
const priorityColor = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };

let nextIssueNumber = 1004;

function Pill({ text, color }) {
  return (
    <span style={{
      display: "inline-block", fontSize: "0.72rem", fontWeight: 700, color: "#fff",
      background: color, padding: "0.2rem 0.6rem", borderRadius: "4px", letterSpacing: "0.3px",
    }}>
      {text}
    </span>
  );
}

function MyIssues() {
  const [issues, setIssues] = useState(initialIssues);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [mode, setMode] = useState("create"); // "create" | "edit" | "view"
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("Open");
  const [priority, setPriority] = useState("Medium");

  const filteredIssues = issues.filter((issue) =>
    issue.issueId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const allFilteredSelected =
    filteredIssues.length > 0 && filteredIssues.every((i) => selectedIds.includes(i.id));

  function toggleSelectAll() {
    if (allFilteredSelected) {
      setSelectedIds(selectedIds.filter((id) => !filteredIssues.some((i) => i.id === id)));
    } else {
      const newIds = filteredIssues.map((i) => i.id);
      setSelectedIds([...new Set([...selectedIds, ...newIds])]);
    }
  }

  function toggleSelectOne(id) {
    setSelectedIds(
      selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]
    );
  }

  function handleBulkDelete() {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${selectedIds.length} issue(s)? This cannot be undone.`
    );
    if (!confirmed) return;
    setIssues(issues.filter((issue) => !selectedIds.includes(issue.id)));
    setSelectedIds([]);
  }

  function openModal(newMode, issue = null) {
    setMode(newMode);
    if (issue) {
      setEditingId(issue.id);
      setTitle(issue.title);
      setStatus(issue.status);
      setPriority(issue.priority);
    } else {
      setEditingId(null);
      setTitle("");
      setStatus("Open");
      setPriority("Medium");
    }
    setShowModal(true);
  }

  function handleSave() {
    if (!title.trim()) return;

    if (editingId) {
      setIssues(issues.map((issue) =>
        issue.id === editingId ? { ...issue, title, status, priority } : issue
      ));
    } else {
      const newIssue = { id: Date.now(), issueId: `ISSUE-${nextIssueNumber}`, title, status, priority };
      nextIssueNumber += 1;
      setIssues([newIssue, ...issues]);
    }
    setShowModal(false);
  }

  function handleDeleteOne(id) {
    const confirmed = window.confirm("Delete this issue? This cannot be undone.");
    if (!confirmed) return;
    setIssues(issues.filter((issue) => issue.id !== id));
    setSelectedIds(selectedIds.filter((x) => x !== id));
  }

  const isReadOnly = mode === "view";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div>
          <div style={{ fontSize: "0.85rem", color: "#6b7280", marginBottom: "0.2rem" }}>Dashboard / My Issues</div>
          <h2 style={{ margin: 0, color: "#1a56a3" }}>My Issues</h2>
        </div>
        <button
          onClick={() => openModal("create")}
          style={{ background: "#2f7ddb", color: "#fff", border: "none", borderRadius: "4px", padding: "0.6rem 1.2rem", fontWeight: 500, cursor: "pointer" }}
        >
          + New Issue
        </button>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.75rem" }}>
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by Issue ID (e.g. ISSUE-1001)"
          style={{ width: "300px", padding: "0.5rem 0.8rem", borderRadius: "4px", border: "1px solid #d1d5db", boxSizing: "border-box" }}
        />

        {selectedIds.length > 0 && (
          <div style={{
            display: "flex", alignItems: "center", gap: "0.75rem", background: "#eef2ff",
            padding: "0.5rem 1rem", borderRadius: "4px",
          }}>
            <span style={{ fontSize: "0.85rem", color: "#374151", fontWeight: 500 }}>
              {selectedIds.length} selected
            </span>
            <button
              onClick={handleBulkDelete}
              style={{ background: "#ef4444", color: "#fff", border: "none", borderRadius: "4px", padding: "0.4rem 0.9rem", fontSize: "0.82rem", fontWeight: 500, cursor: "pointer" }}
            >
              Delete Selected
            </button>
          </div>
        )}
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "6px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
          <thead>
            <tr style={{ background: "#f3f4f6", textAlign: "left" }}>
              <th style={{ padding: "0.75rem 1rem", width: "40px" }}>
                <input type="checkbox" checked={allFilteredSelected} onChange={toggleSelectAll} />
              </th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Issue ID</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Title</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Status</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Priority</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredIssues.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: "1.5rem", textAlign: "center", color: "#6b7280" }}>
                  No issues match that Issue ID.
                </td>
              </tr>
            )}
            {filteredIssues.map((issue) => (
              <tr key={issue.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(issue.id)}
                    onChange={() => toggleSelectOne(issue.id)}
                  />
                </td>
                <td style={{ padding: "0.75rem 1rem", color: "#2f7ddb", fontWeight: 600 }}>{issue.issueId}</td>
                <td style={{ padding: "0.75rem 1rem", color: "#111827" }}>{issue.title}</td>
                <td style={{ padding: "0.75rem 1rem" }}><Pill text={issue.status} color={statusColor[issue.status]} /></td>
                <td style={{ padding: "0.75rem 1rem" }}><Pill text={issue.priority} color={priorityColor[issue.priority]} /></td>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button onClick={() => openModal("view", issue)} style={{ background: "#5aa0e8", color: "#fff", border: "none", borderRadius: "4px", padding: "0.35rem 0.7rem", fontSize: "0.8rem", cursor: "pointer" }}>
                      View
                    </button>
                    <button onClick={() => openModal("edit", issue)} style={{ background: "#2f7ddb", color: "#fff", border: "none", borderRadius: "4px", padding: "0.35rem 0.7rem", fontSize: "0.8rem", cursor: "pointer" }}>
                      Edit
                    </button>
                    <button onClick={() => handleDeleteOne(issue.id)} style={{ background: "#ef4444", color: "#fff", border: "none", borderRadius: "4px", padding: "0.35rem 0.7rem", fontSize: "0.8rem", cursor: "pointer" }}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ background: "#fff", borderRadius: "8px", padding: "1.5rem", width: "380px" }}>
            <h3 style={{ marginTop: 0, color: "#1a56a3" }}>
              {mode === "create" ? "Create New Issue" : mode === "edit" ? "Edit Issue" : "View Issue"}
            </h3>
            <input
              autoFocus={mode !== "view"}
              disabled={isReadOnly}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title"
              style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #d1d5db", marginBottom: "0.75rem", boxSizing: "border-box", background: isReadOnly ? "#f9fafb" : "#fff" }}
            />
            <select
              disabled={isReadOnly}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #d1d5db", marginBottom: "0.75rem", boxSizing: "border-box", background: isReadOnly ? "#f9fafb" : "#fff" }}
            >
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Closed">Closed</option>
            </select>
            <select
              disabled={isReadOnly}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #d1d5db", marginBottom: "1rem", boxSizing: "border-box", background: isReadOnly ? "#f9fafb" : "#fff" }}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
              <button onClick={() => setShowModal(false)} style={{ padding: "0.5rem 1rem", borderRadius: "4px", border: "1px solid #d1d5db", background: "#fff", cursor: "pointer" }}>
                {isReadOnly ? "Close" : "Cancel"}
              </button>
              {!isReadOnly && (
                <button onClick={handleSave} style={{ padding: "0.5rem 1rem", borderRadius: "4px", border: "none", background: "#2f7ddb", color: "#fff", cursor: "pointer" }}>
                  {mode === "edit" ? "Save" : "Create"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyIssues;