import { useEffect, useState } from "react";

import {
  getAttachments,
  uploadAttachment,
  deleteAttachment,
} from "../../services/attachmentService";

import { useAuth } from "../../context/AuthContext";

function AttachmentSection({ issueId }) {
  const { user } = useAuth();

  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);

  async function loadAttachments() {
    try {
      const res = await getAttachments(issueId);
      setAttachments(res.data);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadAttachments();
  }, [issueId]);

  async function handleUpload(e) {
    const file = e.target.files[0];

    if (!file) return;

    try {
      setUploading(true);

      await uploadAttachment(
        issueId,
        file,
        user.id
      );

      loadAttachments();
    } catch (err) {
      console.error(err);

      alert("Upload failed.");
    } finally {
      setUploading(false);

      e.target.value = "";
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete attachment?")) {
      return;
    }

    try {
      await deleteAttachment(id);

      loadAttachments();
    } catch (err) {
      console.error(err);

      alert("Unable to delete attachment.");
    }
  }

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        padding: 20,
        marginBottom: 24,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <h3
          style={{
            margin: 0,
          }}
        >
          Attachments
        </h3>

        <label
          style={{
            background: "#2563eb",
            color: "#fff",
            padding: "10px 18px",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          {uploading
            ? "Uploading..."
            : "Upload"}

          <input
            type="file"
            hidden
            onChange={handleUpload}
          />
        </label>
      </div>

      {attachments.length === 0 && (
        <div
          style={{
            textAlign: "center",
            color: "#6b7280",
            padding: 40,
          }}
        >
          No attachments yet.
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fill,minmax(260px,1fr))",
          gap: 20,
        }}
      >
        {attachments.map((a) => {
          const image =
            a.file_type?.startsWith("image/");

          return (
            <div
              key={a.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                overflow: "hidden",
                background: "#fafafa",
              }}
            >
              {image ? (
                <img
                  src={`http://localhost:8000/attachments/${a.id}/download`}
                  alt={a.file_name}
                  style={{
                    width: "100%",
                    height: 180,
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div
                  style={{
                    height: 180,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 60,
                  }}
                >
                  📄
                </div>
              )}

              <div
                style={{
                  padding: 14,
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    wordBreak: "break-word",
                  }}
                >
                  {a.file_name}
                </div>

                <div
                  style={{
                    color: "#6b7280",
                    fontSize: 12,
                    marginTop: 6,
                  }}
                >
                  {a.uploaded_by_name ??
                    a.uploaded_by}
                </div>

                <div
                  style={{
                    color: "#6b7280",
                    fontSize: 12,
                    marginBottom: 12,
                  }}
                >
                  {new Date(
                    a.created_at
                  ).toLocaleString()}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 10,
                  }}
                >
                  <a
                    href={`http://localhost:8000/attachments/${a.id}/download`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open
                  </a>

                  <button
                    style={{
                      color: "red",
                    }}
                    onClick={() =>
                      handleDelete(a.id)
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AttachmentSection;