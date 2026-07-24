import { useEffect, useMemo, useState } from "react";
import {
  getIssues,
  createIssue,
  updateIssue,
  deleteIssue,
} from "../services/issueService";
import { useAuth } from "../context/AuthContext";

const statusColor = {
  open: "#22c55e",
  in_progress: "#f59e0b",
  closed: "#6b7280",
};

const priorityColor = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#ef4444",
  critical: "#7c3aed",
};

function Pill({ text, color }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 10px",
        borderRadius: 4,
        background: color,
        color: "#fff",
        fontWeight: 600,
        fontSize: 12,
      }}
    >
      {text}
    </span>
  );
}

function MyIssues() {
  const { user } = useAuth();

  const [issues, setIssues] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [page, setPage] = useState(1);

  const [size] = useState(10);

  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("");

  const [priorityFilter, setPriorityFilter] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);

  const [showModal, setShowModal] = useState(false);

  const [mode, setMode] = useState("create");

  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState("");

  const [description, setDescription] = useState("");

  const [priority, setPriority] = useState("medium");

  const [status, setStatus] = useState("open");

  const [assigneeId, setAssigneeId] = useState("");

  const [groupId, setGroupId] = useState("");

  const [estimatedHours, setEstimatedHours] = useState("");

  const [dueDate, setDueDate] = useState("");

  const totalPages = useMemo(() => {
    return Math.ceil(total / size);
  }, [total, size]);

  async function loadIssues() {
    try {
      setLoading(true);

      setError("");

      const params = {
        page,
        size,
      };

      if (search.trim()) {
        params.search = search;
      }

      if (statusFilter) {
        params.status = statusFilter;
      }

      if (priorityFilter) {
        params.priority = priorityFilter;
      }

      const res = await getIssues(params);

      setIssues(res.data.items);

      setTotal(res.data.total);

      setSelectedIds([]);
    } catch (err) {
      console.error(err);

      setError("Failed to load issues.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIssues();
  }, [page, search, statusFilter, priorityFilter]);

  function resetForm() {
    setEditingId(null);

    setTitle("");

    setDescription("");

    setPriority("medium");

    setStatus("open");

    setAssigneeId("");

    setGroupId("");

    setEstimatedHours("");

    setDueDate("");
  }

  function openCreate() {
    resetForm();

    setMode("create");

    setShowModal(true);
  }

  function openView(issue) {
    setMode("view");

    setEditingId(issue.id);

    setTitle(issue.title);

    setDescription(issue.description || "");

    setPriority(issue.priority);

    setStatus(issue.status);

    setAssigneeId(issue.assignee_id || "");

    setGroupId(issue.group_id || "");

    setEstimatedHours(issue.estimated_hours || "");

    setDueDate(
      issue.due_date
        ? issue.due_date.substring(0, 10)
        : ""
    );

    setShowModal(true);
  }

  function openEdit(issue) {
    setMode("edit");

    setEditingId(issue.id);

    setTitle(issue.title);

    setDescription(issue.description || "");

    setPriority(issue.priority);

    setStatus(issue.status);

    setAssigneeId(issue.assignee_id || "");

    setGroupId(issue.group_id || "");

    setEstimatedHours(issue.estimated_hours || "");

    setDueDate(
      issue.due_date
        ? issue.due_date.substring(0, 10)
        : ""
    );

    setShowModal(true);
  }

  const isReadOnly = mode === "view";
    async function handleSave() {
    if (!title.trim()) {
      alert("Title is required");
      return;
    }

    try {
      if (mode === "create") {
        await createIssue({
          title,
          description,
          reporter_id: user?.id || 1,
          assignee_id: assigneeId ? Number(assigneeId) : null,
          group_id: groupId ? Number(groupId) : null,
          priority,
          due_date: dueDate || null,
          estimated_hours: estimatedHours
            ? Number(estimatedHours)
            : null,
        });
      } else {
        await updateIssue(editingId, {
          title,
          description,
          assignee_id: assigneeId
            ? Number(assigneeId)
            : null,
          group_id: groupId
            ? Number(groupId)
            : null,
          priority,
          status,
          due_date: dueDate || null,
          estimated_hours: estimatedHours
            ? Number(estimatedHours)
            : null,
        });
      }

      setShowModal(false);

      resetForm();

      loadIssues();
    } catch (err) {
      console.error(err);

      alert("Unable to save issue.");
    }
  }

  async function handleDelete(id) {
    const ok = window.confirm(
      "Delete this issue?"
    );

    if (!ok) return;

    try {
      await deleteIssue(id);

      loadIssues();
    } catch (err) {
      console.error(err);

      alert("Unable to delete issue.");
    }
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) return;

    const ok = window.confirm(
      `Delete ${selectedIds.length} selected issue(s)?`
    );

    if (!ok) return;

    try {
      await Promise.all(
        selectedIds.map((id) =>
          deleteIssue(id)
        )
      );

      setSelectedIds([]);

      loadIssues();
    } catch (err) {
      console.error(err);

      alert("Bulk delete failed.");
    }
  }

  function toggleSelectOne(id) {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  }

  const allSelected =
    issues.length > 0 &&
    issues.every((i) =>
      selectedIds.includes(i.id)
    );

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds([]);
      return;
    }

    setSelectedIds(
      issues.map((i) => i.id)
    );
  }

  function clearFilters() {
    setSearch("");

    setStatusFilter("");

    setPriorityFilter("");

    setPage(1);
  }

  function previousPage() {
    if (page > 1) {
      setPage(page - 1);
    }
  }

  function nextPage() {
    if (page < totalPages) {
      setPage(page + 1);
    }
  }

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          padding: "80px",
          fontSize: 18,
        }}
      >
        Loading Issues...
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: 40,
          color: "red",
          fontWeight: 600,
        }}
      >
        {error}
      </div>
    );
  }

  return (
    <div>
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "24px",
    }}
  >
    <div>
      <div
        style={{
          color: "#6b7280",
          fontSize: "14px",
          marginBottom: "4px",
        }}
      >
        Dashboard / My Issues
      </div>

      <h2
        style={{
          margin: 0,
          color: "#1a56a3",
        }}
      >
        My Issues
      </h2>
    </div>

    <button
      onClick={openCreate}
      style={{
        background: "#2f7ddb",
        color: "#fff",
        border: "none",
        padding: "10px 18px",
        borderRadius: 6,
        cursor: "pointer",
        fontWeight: 600,
      }}
    >
      + New Issue
    </button>
  </div>

  <div
    style={{
      display: "flex",
      gap: "12px",
      flexWrap: "wrap",
      marginBottom: "20px",
    }}
  >
    <input
      placeholder="Search..."
      value={search}
      onChange={(e) => {
        setPage(1);
        setSearch(e.target.value);
      }}
      style={{
        padding: "10px",
        width: "260px",
        border: "1px solid #ddd",
        borderRadius: 6,
      }}
    />

    <select
      value={statusFilter}
      onChange={(e) => {
        setPage(1);
        setStatusFilter(e.target.value);
      }}
      style={{
        padding: "10px",
        borderRadius: 6,
      }}
    >
      <option value="open">Open</option>
<option value="in_progress">In Progress</option>
<option value="resolved">Resolved</option>
<option value="closed">Closed</option>
<option value="reopened">Reopened</option>
    </select>

    <select
      value={priorityFilter}
      onChange={(e) => {
        setPage(1);
        setPriorityFilter(e.target.value);
      }}
      style={{
        padding: "10px",
        borderRadius: 6,
      }}
    >
      <option value="">All</option>
<option value="low">Low</option>
<option value="medium">Medium</option>
<option value="high">High</option>
<option value="critical">Critical</option>
    </select>

    <button
      onClick={clearFilters}
      style={{
        padding: "10px 16px",
        borderRadius: 6,
        border: "1px solid #ddd",
        cursor: "pointer",
      }}
    >
      Reset
    </button>

    {selectedIds.length > 0 && (
      <button
        onClick={handleBulkDelete}
        style={{
          background: "#ef4444",
          color: "#fff",
          border: "none",
          borderRadius: 6,
          padding: "10px 16px",
          cursor: "pointer",
          marginLeft: "auto",
        }}
      >
        Delete Selected ({selectedIds.length})
      </button>
    )}
  </div>

  <div
    style={{
      background: "#fff",
      borderRadius: 8,
      overflow: "hidden",
      border: "1px solid #e5e7eb",
    }}
  >
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
      }}
    >
      <thead
        style={{
          background: "#f3f4f6",
        }}
      >
        <tr>
          <th style={{ padding: 12 }}>
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
            />
          </th>

          <th style={{ padding: 12 }}>ID</th>

          <th style={{ padding: 12 }}>Title</th>

          <th style={{ padding: 12 }}>Reporter</th>

          <th style={{ padding: 12 }}>Assignee</th>

          <th style={{ padding: 12 }}>Group</th>

          <th style={{ padding: 12 }}>Status</th>

          <th style={{ padding: 12 }}>Priority</th>

          <th style={{ padding: 12 }}>Actions</th>
        </tr>
      </thead>

      <tbody>
        {issues.length === 0 && (
          <tr>
            <td
              colSpan={9}
              style={{
                textAlign: "center",
                padding: "40px",
                color: "#6b7280",
              }}
            >
              No Issues Found
            </td>
          </tr>
        )}

        {issues.map((issue) => (
          <tr
            key={issue.id}
            style={{
              borderTop: "1px solid #e5e7eb",
            }}
          >
            <td style={{ padding: 12 }}>
              <input
                type="checkbox"
                checked={selectedIds.includes(issue.id)}
                onChange={() =>
                  toggleSelectOne(issue.id)
                }
              />
            </td>

            <td style={{ padding: 12 }}>
              #{issue.id}
            </td>

            <td style={{ padding: 12 }}>
              {issue.title}
            </td>

            <td style={{ padding: 12 }}>
              {issue.reporter_id}
            </td>

            <td style={{ padding: 12 }}>
              {issue.assignee_id ?? "-"}
            </td>

            <td style={{ padding: 12 }}>
              {issue.group_id ?? "-"}
            </td>

            <td style={{ padding: 12 }}>
              <Pill
                text={issue.status}
                color={
                  statusColor[issue.status]
                }
              />
            </td>

            <td style={{ padding: 12 }}>
              <Pill
                text={issue.priority}
                color={
                  priorityColor[
                    issue.priority
                  ]
                }
              />
            </td>

            <td style={{ padding: 12 }}>
              <div
                style={{
                  display: "flex",
                  gap: 8,
                }}
              >
                <button
                  onClick={() =>
                    openView(issue)
                  }
                >
                  View
                </button>

                <button
                  onClick={() =>
                    openEdit(issue)
                  }
                >
                  Edit
                </button>

                <button
                  style={{
                    color: "red",
                  }}
                  onClick={() =>
                    handleDelete(issue.id)
                  }
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
        <div
        style={{
          marginTop: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            color: "#6b7280",
          }}
        >
          Showing {issues.length} of {total} issues
        </span>

        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <button
            disabled={page === 1}
            onClick={previousPage}
            style={{
              padding: "8px 14px",
              cursor: page === 1 ? "not-allowed" : "pointer",
            }}
          >
            Previous
          </button>

          <span>
            Page {page} of {Math.max(totalPages, 1)}
          </span>

          <button
            disabled={page >= totalPages}
            onClick={nextPage}
            style={{
              padding: "8px 14px",
              cursor:
                page >= totalPages
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              width: "650px",
              background: "#fff",
              borderRadius: 8,
              padding: 24,
            }}
          >
            <h2
              style={{
                marginTop: 0,
                color: "#1a56a3",
              }}
            >
              {mode === "create"
                ? "Create Issue"
                : mode === "edit"
                ? "Edit Issue"
                : "View Issue"}
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
              }}
            >
              <div
                style={{
                  gridColumn: "1 / span 2",
                }}
              >
                <label>Title</label>

                <input
                  disabled={isReadOnly}
                  value={title}
                  onChange={(e) =>
                    setTitle(e.target.value)
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                />
              </div>

              <div
                style={{
                  gridColumn: "1 / span 2",
                }}
              >
                <label>Description</label>

                <textarea
                  disabled={isReadOnly}
                  rows={4}
                  value={description}
                  onChange={(e) =>
                    setDescription(
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                />
              </div>

              <div>
                <label>Priority</label>

                <select
                  disabled={isReadOnly}
                  value={priority}
                  onChange={(e) =>
                    setPriority(
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                >
                  <option value="low">Low</option>
<option value="medium">Medium</option>
<option value="high">High</option>
<option value="critical">Critical</option>
                </select>
              </div>

              <div>
                <label>Status</label>

                <select
                  disabled={
                    isReadOnly ||
                    mode === "create"
                  }
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                >
                  <option value="open">Open</option>
<option value="in_progress">In Progress</option>
<option value="resolved">Resolved</option>
<option value="closed">Closed</option>
<option value="reopened">Reopened</option>
                </select>
              </div>

              <div>
                <label>Assignee Id</label>

                <input
                  disabled={isReadOnly}
                  value={assigneeId}
                  onChange={(e) =>
                    setAssigneeId(
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                />
              </div>

              <div>
                <label>Group Id</label>

                <input
                  disabled={isReadOnly}
                  value={groupId}
                  onChange={(e) =>
                    setGroupId(
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                />
              </div>

              <div>
                <label>Estimated Hours</label>

                <input
                  disabled={isReadOnly}
                  type="number"
                  value={estimatedHours}
                  onChange={(e) =>
                    setEstimatedHours(
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                />
              </div>

              <div>
                <label>Due Date</label>

                <input
                  disabled={isReadOnly}
                  type="date"
                  value={dueDate}
                  onChange={(e) =>
                    setDueDate(
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 10,
                    marginTop: 4,
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 24,
              }}
            >
              <button
                onClick={() =>
                  setShowModal(false)
                }
              >
                {isReadOnly
                  ? "Close"
                  : "Cancel"}
              </button>

              {!isReadOnly && (
                <button
                  onClick={handleSave}
                  style={{
                    background: "#2f7ddb",
                    color: "#fff",
                    border: "none",
                    padding:
                      "10px 18px",
                  }}
                >
                  {mode === "create"
                    ? "Create"
                    : "Save"}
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