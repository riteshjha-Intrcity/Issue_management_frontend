import { useEffect, useState } from "react";
import { addMember, getMembers, removeMember, updateGroup } from "../../services/groupService";
import { getUsers } from "../../services/userService";

function EditGroupDialog({
  open,
  group,
  onClose,
  onSuccess,
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [memberIds, setMemberIds] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingMember, setSavingMember] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // populate the form whenever a different group is opened for editing
  useEffect(() => {
    if (open && group) {
      setName(group.name || "");
      setDescription(group.description || "");
      setError("");

      let cancelled = false;
      setLoadingUsers(true);
      Promise.all([getUsers(), getMembers(group.id)])
        .then(([usersRes, membersRes]) => {
          if (cancelled) return;
          const users = usersRes.data || [];
          const members = membersRes.data || [];
          setAllUsers(users);
          setMemberIds(members.map((member) => Number(member.user_id)).filter(Boolean));
        })
        .catch(() => {
          if (!cancelled) {
            setAllUsers([]);
            setMemberIds([]);
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingUsers(false);
        });

      return () => {
        cancelled = true;
      };
    }
  }, [open, group]);

  if (!open || !group) return null;

  const filteredUsers = (allUsers || []).filter((userEntry) => {
    const label = `${userEntry.name || ""} ${userEntry.full_name || ""} ${userEntry.username || ""}`.toLowerCase();
    return label.includes(searchText.toLowerCase());
  });

  const selectedCount = memberIds.filter(Boolean).length;

  function toggleMember(userId) {
    setMemberIds((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]));
  }

  async function handleSave() {
    if (!name.trim()) {
      setError("Group name is required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await updateGroup(group.id, {
        name: name.trim(),
        description: description.trim(),
      });

      setSavingMember(true);
      const currentMembers = new Set(memberIds.map((id) => Number(id)));
      const existingMembers = new Set((group.members || []).map((member) => Number(member.user_id || member.id)));

      for (const userId of Array.from(existingMembers)) {
        if (!currentMembers.has(userId)) {
          try {
            await removeMember(group.id, userId);
          } catch (err) {
            console.warn("Failed to remove member:", err);
          }
        }
      }

      for (const userId of Array.from(currentMembers)) {
        if (!existingMembers.has(userId)) {
          try {
            await addMember(group.id, userId);
          } catch (err) {
            console.warn("Failed to add member:", err);
          }
        }
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      console.error(err);

      setError(
        err?.response?.data?.detail ||
          "Unable to update group."
      );
    } finally {
      setLoading(false);
      setSavingMember(false);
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
          Edit Group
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
              Members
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
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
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
                  filteredUsers.map((userEntry) => {
                    const memberId = Number(userEntry.id);
                    const checked = memberIds.includes(memberId);
                    const label = userEntry.name || userEntry.full_name || userEntry.username || `User #${memberId}`;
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
            onClick={handleSave}
            disabled={loading || savingMember}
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
            {loading || savingMember
              ? "Saving..."
              : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EditGroupDialog;