import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { getIssue } from "../../services/issueService";

import IssueHeader from "./IssueHeader";
import IssueInfo from "./IssueInfo";
import IssueSidebar from "./IssueSidebar";
import CommentSection from "./CommentSection";
import AttachmentSection from "./AttachmentSection";
import ActivitySection from "./ActivitySection";
import EditIssueDialog from "./EditIssueDialog";

function IssueDetail({ mode = "my" }) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);

  async function loadIssue() {
    try {
      setLoading(true);
      setError("");

      const res = await getIssue(id);

      setIssue(res.data);
    } catch (err) {
      console.error(err);
      setError("Unable to load issue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIssue();
  }, [id]);

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "300px",
          fontSize: 18,
          fontWeight: 600,
        }}
      >
        Loading Issue...
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: 60,
          color: "#dc2626",
          fontWeight: 600,
          textAlign: "center",
        }}
      >
        {error}
      </div>
    );
  }

  if (!issue) {
    return (
      <div
        style={{
          padding: 60,
          textAlign: "center",
        }}
      >
        Issue not found.
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: 1400,
        margin: "0 auto",
        padding: 24,
      }}
    >
      <button
        onClick={() => navigate(-1)}
        style={{
          marginBottom: 20,
          padding: "8px 14px",
          borderRadius: 6,
          border: "1px solid #d1d5db",
          background: "#fff",
          cursor: "pointer",
          fontWeight: 500,
        }}
      >
        ← Back
      </button>

      <IssueHeader
        issue={issue}
        mode={mode}
        onEdit={() => setEditOpen(true)}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2.2fr 1fr",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* LEFT COLUMN */}

        <div>
          <IssueInfo issue={issue} />

          <ActivitySection issueId={issue.id} />

          <CommentSection issueId={issue.id} />

          <AttachmentSection issueId={issue.id} />
        </div>

        {/* RIGHT COLUMN */}

        <div>
          <IssueSidebar
            issue={issue}
            mode={mode}
            onEdit={() => setEditOpen(true)}
          />
        </div>
      </div>

      <EditIssueDialog
        open={editOpen}
        issue={issue}
        mode={mode}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          loadIssue();
        }}
      />
    </div>
  );
}

export default IssueDetail;