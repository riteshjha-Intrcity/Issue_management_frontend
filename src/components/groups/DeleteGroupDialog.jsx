import { useState } from "react";

function DeleteGroupDialog({
  open,
  group,
  onClose,
  onConfirm,
}) {
  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  if (!open || !group) return null;

  async function handleConfirm() {
    try {
      setLoading(true);
      setError("");

      await onConfirm?.();
    } catch (err) {
      console.error(err);

      setError(
        err?.response?.data?.detail ||
          "Unable to delete group."
      );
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
          width: 440,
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
            color: "#dc2626",
          }}
        >
          Delete Group
        </div>

        <div
          style={{
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 14,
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

          <p style={{ margin: 0, color: "#374151", fontSize: 14 }}>
            Are you sure you want to delete{" "}
            <strong>{group.name}</strong>? This will
            remove the group and its member
            associations. This action cannot be
            undone.
          </p>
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
            onClick={handleConfirm}
            disabled={loading}
            style={{
              padding:
                "10px 18px",
              border: "none",
              background:
                "#dc2626",
              color: "#fff",
              borderRadius: 6,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {loading
              ? "Deleting..."
              : "Delete Group"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteGroupDialog;