import { useEffect, useState } from "react";
import { addMember, createGroup } from "../../services/groupService";
import { getUsers } from "../../services/userService";
import { useAuth } from "../../context/AuthContext";

function CreateGroupDialog({
  open,
  onClose,
  onSuccess,
}) {
  const { user } = useAuth();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [memberIds, setMemberIds] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoadingUsers(true);

    getUsers()
      .then((res) => {
        if (!cancelled) {
          const list = res.data || [];
          setUsers(list);
          if (user?.id && memberIds.length === 0) {
            setMemberIds([user.id]);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setUsers([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingUsers(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, user?.id]);

  useEffect(() => {
    if (!open) return;
    if (user?.id && memberIds.length === 0) {
      setMemberIds([user.id]);
    }
  }, [open, user?.id, memberIds.length]);

  if (!open) return null;

  const filteredUsers = (users || []).filter((member) => {
    const label = `${member.name || ""} ${member.full_name || ""} ${member.username || ""}`.toLowerCase();
    return label.includes(searchText.toLowerCase());
  });

  const selectedCount = memberIds.filter(Boolean).length;

  function toggleMember(userId) {
    setMemberIds((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]));
  }

  async function handleCreate() {
    if (!name.trim()) {
      setError("Group name is required.");
      return;
    }

    if (!user?.id) {
      setError("You must be logged in to create a group.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const createdGroup = await createGroup({
        name: name.trim(),
        description: description.trim(),
        created_by: user.id,
      });

      const groupId = createdGroup?.data?.id || createdGroup?.data?.group?.id || null;
      const selectedMembers = Array.from(new Set([...(user?.id ? [user.id] : []), ...memberIds]));

      if (groupId) {
        for (const memberId of selectedMembers) {
          if (Number(memberId) === Number(user.id)) continue;
          try {
            await addMember(groupId, memberId);
          } catch (memberErr) {
            console.warn("Failed to add member to group:", memberErr);
          }
        }
      }

      setName("");
      setDescription("");
      setMemberIds(user?.id ? [user.id] : []);

      onSuccess?.(createdGroup?.data || { id: groupId });
      onClose();
    } catch (err) {
      console.error(err);

      setError(
        err?.response?.data?.detail ||
          "Unable to create group."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background:
          "rgba(0,0,0,.45)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 5000,
      }}
    >
      <div
        style={{
          width: 500,
          background: "#fff",
          borderRadius: 8,
          overflow: "hidden",
          boxShadow:
            "0 15px 40px rgba(0,0,0,.2)",
        }}
      >
        <div
          style={{
            padding: "18px 24px",
            borderBottom:
              "1px solid #e5e7eb",
            fontWeight: 700,
            fontSize: 18,
            color: "#1a56a3",
          }}
        >
          Create Group
        </div>

        <div
          style={{
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {error && (
            <div
              style={{
                background:
                  "#fef2f2",
                color: "#dc2626",
                padding: 12,
                borderRadius: 6,
                fontSize: 14,
              }}
            >
              {error}
            </div>
          )}

          <div>
            <label
              style={{
                display: "block",
                marginBottom: 6,
                fontWeight: 600,
              }}
            >
              Group Name
            </label>

            <input
              value={name}
              onChange={(e) =>
                setName(
                  e.target.value
                )
              }
              placeholder="Backend Team"
              style={{
                width: "100%",
                padding: 10,
                border:
                  "1px solid #d1d5db",
                borderRadius: 6,
                fontSize: 14,
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                marginBottom: 6,
                fontWeight: 600,
              }}
            >
              Description
            </label>

            <textarea
              rows={4}
              value={description}
              onChange={(e) =>
                setDescription(
                  e.target.value
                )
              }
              placeholder="Optional..."
              style={{
                width: "100%",
                padding: 10,
                border:
                  "1px solid #d1d5db",
                borderRadius: 6,
                resize: "vertical",
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                marginBottom: 8,
                fontWeight: 600,
              }}
            >
              Select members
            </label>
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 10,
                display: "flex",
                flexDirection: "column",
                gap: 8,
                background: "#f8fafc",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search by name..."
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    border: "1px solid #d1d5db",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const filteredIds = filteredUsers.map((m) => Number(m.id));
                    const allSelected = filteredIds.length > 0 && filteredIds.every((id) => memberIds.includes(id));
                    if (allSelected) {
                      setMemberIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
                    } else {
                      setMemberIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
                    }
                  }}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    border: "1px solid #2563eb",
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {filteredUsers.length > 0 && filteredUsers.every((m) => memberIds.includes(Number(m.id)))
                    ? "Deselect All"
                    : "Select All"}
                </button>
                <span style={{ fontSize: 12, color: "#475569", background: "#e2e8f0", borderRadius: 999, padding: "4px 8px", fontWeight: 600 }}>
                  {selectedCount} selected
                </span>
              </div>

              <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                {loadingUsers ? (
                  <div style={{ fontSize: 13, color: "#64748b" }}>Loading members...</div>
                ) : filteredUsers.length === 0 ? (
                  <div style={{ fontSize: 13, color: "#64748b" }}>No matching people found.</div>
                ) : (
                  filteredUsers.map((member) => {
                    const memberId = Number(member.id);
                    const checked = memberIds.includes(memberId);
                    const label = member.name || member.full_name || member.username || `User #${memberId}`;
                    return (
                      <label
                        key={memberId}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          fontSize: 14,
                          color: "#111827",
                          cursor: "pointer",
                          padding: "8px 10px",
                          borderRadius: 8,
                          background: checked ? "#dbeafe" : "#fff",
                          border: checked ? "1px solid #93c5fd" : "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <input type="checkbox" checked={checked} onChange={() => toggleMember(memberId)} />
                          <span>{label}</span>
                        </span>
                        {checked && <span style={{ fontSize: 11, color: "#1d4ed8", fontWeight: 700 }}>Added</span>}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent:
              "flex-end",
            gap: 10,
            padding: 20,
            borderTop:
              "1px solid #e5e7eb",
          }}
        >
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              padding:
                "10px 18px",
              border:
                "1px solid #d1d5db",
              background:
                "#fff",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>

          <button
            onClick={handleCreate}
            disabled={loading}
            style={{
              padding:
                "10px 18px",
              border: "none",
              background:
                "#2563eb",
              color: "#fff",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {loading
              ? "Creating..."
              : "Create Group"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateGroupDialog;