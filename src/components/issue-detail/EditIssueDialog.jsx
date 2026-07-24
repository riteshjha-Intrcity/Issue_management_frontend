import { useEffect, useState } from "react";

import { updateIssue } from "../../services/issueService";
import { getUsers } from "../../services/userService";
import { getGroups } from "../../services/groupService";

const STATUS_OPTIONS = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "REOPENED",
  "CLOSED",
];

const PRIORITY_OPTIONS = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
];

function EditIssueDialog({
  open,
  issue,
  mode,
  onClose,
  onSaved,
}) {
  const [loading, setLoading] = useState(false);

  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);

  const [form, setForm] = useState({
    title: "",
    description: "",
    status: "OPEN",
    priority: "MEDIUM",
    assignee_id: "",
    group_id: "",
    due_date: "",
    estimated_hours: "",
    actual_hours: "",
  });

  useEffect(() => {
    if (!open || !issue) return;

    setForm({
      title: issue.title || "",
      description: issue.description || "",
      status: issue.status || "OPEN",
      priority: issue.priority || "MEDIUM",
      assignee_id: issue.assignee_id || "",
      group_id: issue.group_id || "",
      due_date: issue.due_date
        ? issue.due_date.slice(0, 10)
        : "",
      estimated_hours:
        issue.estimated_hours ?? "",
      actual_hours:
        issue.actual_hours ?? "",
    });

    loadDropdowns();
  }, [open, issue]);

  async function loadDropdowns() {
    try {
      const [usersRes, groupsRes] =
        await Promise.all([
          getUsers(),
          getGroups(),
        ]);

      setUsers(usersRes.data || []);
      setGroups(groupsRes.data || []);
    } catch (err) {
      console.error(err);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSave() {
    try {
      setLoading(true);

      await updateIssue(issue.id, {
        ...form,
        assignee_id:
          form.assignee_id || null,
        group_id:
          form.group_id || null,
        estimated_hours:
          form.estimated_hours === ""
            ? null
            : Number(form.estimated_hours),
        actual_hours:
          form.actual_hours === ""
            ? null
            : Number(form.actual_hours),
      });

      onSaved();
    } catch (err) {
      console.error(err);

      alert("Unable to update issue.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background:
          "rgba(0,0,0,0.45)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 9999,
      }}
    >
      <div
        style={{
          width: 700,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 8,
          padding: 24,
        }}
      >
        <h2>Edit Issue</h2>

        <div
          style={{
            display: "grid",
            gap: 16,
          }}
        >
          <div>
            <label>Title</label>

            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              style={{
                width: "100%",
                padding: 8,
              }}
            />
          </div>

          <div>
            <label>Description</label>

            <textarea
              rows={5}
              name="description"
              value={form.description}
              onChange={handleChange}
              style={{
                width: "100%",
                padding: 8,
              }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "1fr 1fr",
              gap: 16,
            }}
          >
            <div>
              <label>Status</label>

              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: 8,
                }}
              >
                {STATUS_OPTIONS.map(
                  (status) => (
                    <option
                      key={status}
                      value={status}
                    >
                      {status.replaceAll(
                        "_",
                        " "
                      )}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label>Priority</label>

              <select
                name="priority"
                value={form.priority}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: 8,
                }}
              >
                {PRIORITY_OPTIONS.map(
                  (priority) => (
                    <option
                      key={priority}
                      value={priority}
                    >
                      {priority}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "1fr 1fr",
              gap: 16,
            }}
          >
            <div>
              <label>Assignee</label>

              <select
                name="assignee_id"
                value={form.assignee_id}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: 8,
                }}
              >
                <option value="">
                  Unassigned
                </option>

                {users.map((u) => (
                  <option
                    key={u.id}
                    value={u.id}
                  >
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Group</label>

              <select
                name="group_id"
                value={form.group_id}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: 8,
                }}
              >
                <option value="">
                  Select Group
                </option>

                {groups.map((g) => (
                  <option
                    key={g.id}
                    value={g.id}
                  >
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "1fr 1fr 1fr",
              gap: 16,
            }}
          >
            <div>
              <label>Due Date</label>

              <input
                type="date"
                name="due_date"
                value={form.due_date}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: 8,
                }}
              />
            </div>

            <div>
              <label>
                Estimated Hours
              </label>

              <input
                type="number"
                name="estimated_hours"
                value={
                  form.estimated_hours
                }
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: 8,
                }}
              />
            </div>

            <div>
              <label>
                Actual Hours
              </label>

              <input
                type="number"
                name="actual_hours"
                value={
                  form.actual_hours
                }
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: 8,
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent:
              "flex-end",
            gap: 12,
            marginTop: 24,
          }}
        >
          <button
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={loading}
          >
            {loading
              ? "Saving..."
              : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EditIssueDialog;