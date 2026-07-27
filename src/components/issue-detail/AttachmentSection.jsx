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
      await uploadAttachment(issueId, file, user.id);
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
    <div className="card">
      <div className="card-header">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Attachments</span>
          <label
            style={{
              background: "var(--primary)",
              color: "#ffffff",
              padding: "10px 18px",
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              fontSize: "var(--font-size-sm)",
              fontWeight: 600,
              marginBottom: 0,
            }}
          >
            {uploading ? "Uploading..." : "Upload"}
            <input
              type="file"
              hidden
              onChange={handleUpload}
            />
          </label>
        </div>
      </div>

      <div className="card-content">
        {attachments.length === 0 ? (
          <div style={{
            textAlign: "center",
            color: "var(--text-secondary)",
            padding: "40px 0",
          }}>
            No attachments yet.
          </div>
        ) : (
          <div className="attachments-grid">
            {attachments.map((a) => {
              const isImage = a.file_type?.startsWith("image/");

              return (
                <div key={a.id} className="attachment-card">
                  {isImage ? (
                    <img
                      src={`http://localhost:8000/attachments/${a.id}/download`}
                      alt={a.file_name}
                      style={{
                        width: "100%",
                        height: "180px",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  ) : (
                    <div className="attachment-preview">
                      📄
                    </div>
                  )}

                  <div className="attachment-info">
                    <div className="attachment-name">
                      {a.file_name}
                    </div>

                    <div className="attachment-meta">
                      {a.uploaded_by_name ?? a.uploaded_by}
                    </div>

                    <div className="attachment-meta">
                      {new Date(a.created_at).toLocaleDateString()}
                    </div>

                    <div className="attachment-actions">
                      <a
                        href={`http://localhost:8000/attachments/${a.id}/download`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open
                      </a>

                      <button
                        onClick={() => handleDelete(a.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default AttachmentSection;