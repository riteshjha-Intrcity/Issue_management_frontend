import { useEffect, useState } from "react";
import { updateGroup } from "../../services/groupService";

function EditGroupDialog({
  open,
  group,
  onClose,
  onSuccess,
}) {
  const [name, setName] = useState("");
  const [description, setDescription] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  // populate the form whenever a different group is opened for editing
  useEffect(() => {
    if (open && group) {
      setName(group.name || "");
      setDescription(group.description || "");
      setError("");
    }
  }, [open, group]);

  if (!open || !group) return null;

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
              ? "Saving..."
              : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EditGroupDialog;