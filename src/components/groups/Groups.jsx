import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getGroups,
  getMembers,
  deleteGroup,
} from "../../services/groupService";
import { getIssues } from "../../services/issueService";

import CreateGroupDialog from "../groups/CreateGroupDialog";
import EditGroupDialog from "../groups/EditGroupDialog";
import DeleteGroupDialog from "../groups/DeleteGroupDialog";

const PAGE_SIZE = 10;

// Actual IssuePriority enum values confirmed from a 422 response: the
// backend expects lowercase strings, not uppercase.
const PRIORITY_ORDER = ["critical", "high", "medium", "low"];
const PRIORITY_LABELS = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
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

const inputStyle = {
  width: "280px",
  padding: "10px",
  border: "1px solid #d1d5db",
  borderRadius: 6,
};

function Groups() {
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [page, setPage] =
    useState(1);

  const [total, setTotal] =
    useState(0);

  const [search, setSearch] =
    useState("");

  const [showCreate, setShowCreate] =
    useState(false);

  const [showEdit, setShowEdit] =
    useState(false);

  const [showDelete, setShowDelete] =
    useState(false);

  const [selectedGroup, setSelectedGroup] =
    useState(null);

  // real member counts and issue totals, keyed by group id — fetched
  // separately since GroupResponse doesn't include either.
  const [memberCounts, setMemberCounts] = useState({});
  const [issueCounts, setIssueCounts] = useState({});
  const [issueBreakdowns, setIssueBreakdowns] = useState({});
  const [breakdownLoadingId, setBreakdownLoadingId] = useState(null);
  const [hoveredGroupId, setHoveredGroupId] = useState(null);

  const loadGroups = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getGroups();

      let data = [];

      // supports both paginated and plain array API

      if (Array.isArray(res.data)) {
        data = res.data;
      } else if (res.data.items) {
        data = res.data.items;
      }

      if (search.trim()) {
        data = data.filter((g) =>
          g.name
            ?.toLowerCase()
            .includes(search.toLowerCase())
        );
      }

      setTotal(data.length);

      const start =
        (page - 1) * PAGE_SIZE;

      const end =
        start + PAGE_SIZE;

      setGroups(
        data.slice(start, end)
      );
    } catch (err) {
      console.error(err);

      setError(
        "Unable to load groups."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  // fetch real member count + total issue count for whichever groups are
  // showing on the current page
  useEffect(() => {
    if (groups.length === 0) return;
    let cancelled = false;

    Promise.all(
      groups.map((g) =>
        Promise.all([
          getMembers(g.id),
          getIssues({ group_id: g.id, size: 1 }),
        ])
      )
    )
      .then((results) => {
        if (cancelled) return;

        const mCounts = {};
        const iCounts = {};

        groups.forEach((g, idx) => {
          mCounts[g.id] = results[idx][0].data.length;
          iCounts[g.id] = results[idx][1].data.total;
        });

        setMemberCounts((prev) => ({ ...prev, ...mCounts }));
        setIssueCounts((prev) => ({ ...prev, ...iCounts }));
      })
      .catch((err) => console.error(err));

    return () => {
      cancelled = true;
    };
  }, [groups]);

  // priority breakdown is only fetched the first time a row is hovered,
  // then cached — avoids 4 extra calls per row on every page load
  function handleHoverIssues(groupId) {
    setHoveredGroupId(groupId);

    if (issueBreakdowns[groupId] || breakdownLoadingId === groupId) return;

    setBreakdownLoadingId(groupId);

    Promise.all(
      PRIORITY_ORDER.map((p) =>
        getIssues({ group_id: groupId, priority: p, size: 1 })
      )
    )
      .then((results) => {
        const breakdown = {};
        PRIORITY_ORDER.forEach((p, idx) => {
          breakdown[p] = results[idx].data.total;
        });
        setIssueBreakdowns((prev) => ({ ...prev, [groupId]: breakdown }));
      })
      .catch((err) => console.error(err))
      .finally(() =>
        setBreakdownLoadingId((id) => (id === groupId ? null : id))
      );
  }

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  function openGroup(group) {
    navigate(
      `/dashboard/groups/${group.id}`
    );
  }

  function editGroup(group) {
    setSelectedGroup(group);
    setShowEdit(true);
  }

  function confirmDelete(group) {
    setSelectedGroup(group);
    setShowDelete(true);
  }

  async function handleDelete() {
    try {
      await deleteGroup(
        selectedGroup.id
      );

      setShowDelete(false);

      loadGroups();
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <>
          <div style={{ marginBottom: "1rem" }}>
        <div
          style={{
            fontSize: "0.85rem",
            color: "#6b7280",
            marginBottom: 4,
          }}
        >
          Dashboard / Group Management
        </div>

        <h2
          style={{
            margin: 0,
            color: "#1a56a3",
          }}
        >
          Group Management
        </h2>

        <p
          style={{
            marginTop: 4,
            color: "#6b7280",
          }}
        >
          Create, edit and manage project groups
        </p>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <input
          value={search}
          placeholder="Search Groups..."
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={inputStyle}
        />

        <button
          onClick={() => setShowCreate(true)}
          style={{
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            padding: "10px 18px",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          + Create Group
        </button>
      </div>

      {loading && (
        <p>Loading groups...</p>
      )}

      {error && (
        <p
          style={{
            color: "#dc2626",
          }}
        >
          {error}
        </p>
      )}

      <div
        style={{
          background: "#fff",
          borderRadius: 8,
          overflow: "hidden",
          boxShadow:
            "0 2px 10px rgba(0,0,0,.08)",
        }}
      >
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
                borderBottom:
                  "1px solid #e5e7eb",
              }}
            >
              <th style={th}>ID</th>

              <th style={th}>
                Group Name
              </th>

              <th style={th}>
                Description
              </th>

              <th style={th}>
                Members
              </th>

              <th style={th}>
                Issues
              </th>

              <th style={th}>
                Created
              </th>

              <th style={th}>
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {!loading &&
              groups.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: 40,
                      textAlign:
                        "center",
                    }}
                  >
                    No Groups Found
                  </td>
                </tr>
              )}

            {groups.map((group) => (
              <tr
                key={group.id}
                onClick={() =>
                  openGroup(group)
                }
                style={{
                  borderTop:
                    "1px solid #eee",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background =
                    "#f9fafb";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background =
                    "#fff";
                }}
              >
                <td
                  style={{
                    ...td,
                    color: "#2563eb",
                    fontWeight: 600,
                  }}
                >
                  {group.id}
                </td>

                <td
                  style={{
                    ...td,
                    fontWeight: 600,
                  }}
                >
                  {group.name}
                </td>

                <td style={td}>
                  {group.description ||
                    "-"}
                </td>

                <td style={td}>
                  {memberCounts[group.id] ?? "…"}
                </td>

                <td
                  style={{ ...td, position: "relative" }}
                  onMouseEnter={(e) => {
                    e.stopPropagation();
                    handleHoverIssues(group.id);
                  }}
                  onMouseLeave={(e) => {
                    e.stopPropagation();
                    setHoveredGroupId(null);
                  }}
                >
                  {issueCounts[group.id] ?? "…"}

                  {hoveredGroupId === group.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: "absolute",
                        top: "100%",
                        left: 18,
                        marginTop: 4,
                        background: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: 8,
                        boxShadow: "0 10px 25px rgba(0,0,0,.15)",
                        padding: "10px 14px",
                        zIndex: 20,
                        minWidth: 170,
                        cursor: "default",
                      }}
                    >
                      {breakdownLoadingId === group.id &&
                      !issueBreakdowns[group.id] ? (
                        <div style={{ fontSize: 13, color: "#6b7280" }}>
                          Loading...
                        </div>
                      ) : (
                        PRIORITY_ORDER.map((p) => (
                          <div
                            key={p}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: 20,
                              fontSize: 13,
                              padding: "3px 0",
                              color: "#374151",
                            }}
                          >
                            <span>{PRIORITY_LABELS[p]}</span>
                            <strong>
                              {issueBreakdowns[group.id]?.[p] ?? 0}
                            </strong>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </td>

                <td style={td}>
                  {group.created_at
                    ? new Date(
                        group.created_at
                      ).toLocaleDateString()
                    : "-"}
                </td>

                <td
                  style={td}
                  onClick={(e) =>
                    e.stopPropagation()
                  }
                >
                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                    }}
                  >
                    <button
                      onClick={() =>
                        editGroup(group)
                      }
                      style={{
                        border: "none",
                        background:
                          "#2563eb",
                        color: "#fff",
                        padding:
                          "7px 12px",
                        borderRadius: 4,
                        cursor:
                          "pointer",
                      }}
                    >
                      Edit
                    </button>

                    <button
                      onClick={() =>
                        confirmDelete(
                          group
                        )
                      }
                      style={{
                        border: "none",
                        background:
                          "#dc2626",
                        color: "#fff",
                        padding:
                          "7px 12px",
                        borderRadius: 4,
                        cursor:
                          "pointer",
                      }}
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
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: 15,
          marginTop: 20,
        }}
      >
        <button
          disabled={page === 1}
          onClick={() => setPage((p) => p - 1)}
          style={{
            padding: "8px 14px",
            border: "1px solid #d1d5db",
            background: page === 1 ? "#f3f4f6" : "#fff",
            borderRadius: 6,
            cursor: page === 1 ? "not-allowed" : "pointer",
          }}
        >
          Previous
        </button>

        <span
          style={{
            fontWeight: 500,
            color: "#374151",
          }}
        >
          Page {page} of {totalPages}
        </span>

        <button
          disabled={page === totalPages}
          onClick={() => setPage((p) => p + 1)}
          style={{
            padding: "8px 14px",
            border: "1px solid #d1d5db",
            background:
              page === totalPages
                ? "#f3f4f6"
                : "#fff",
            borderRadius: 6,
            cursor:
              page === totalPages
                ? "not-allowed"
                : "pointer",
          }}
        >
          Next
        </button>
      </div>

      <CreateGroupDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSuccess={() => {
          setShowCreate(false);
          loadGroups();
        }}
      />

      <EditGroupDialog
        open={showEdit}
        group={selectedGroup}
        onClose={() => {
          setShowEdit(false);
          setSelectedGroup(null);
        }}
        onSuccess={() => {
          setShowEdit(false);
          setSelectedGroup(null);
          loadGroups();
        }}
      />

      <DeleteGroupDialog
        open={showDelete}
        group={selectedGroup}
        onClose={() => {
          setShowDelete(false);
          setSelectedGroup(null);
        }}
        onConfirm={handleDelete}
      />
    </>
  );
}

export default Groups;