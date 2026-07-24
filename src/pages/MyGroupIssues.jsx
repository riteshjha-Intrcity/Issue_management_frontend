import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const initialIssues = [
  {
    id: 1, issueId: "GRP-3001", title: "API timeout on bulk ticket upload",
    status: "Open", priority: "High", assignee: "Rahul",
    comments: [
      { id: 1, author: "Priya", text: "Seeing this too, happens on files over 5MB.", time: "2 days ago", replies: [] },
    ],
  },
  {
    id: 2, issueId: "GRP-3002", title: "Group filter dropdown not persisting",
    status: "In Progress", priority: "Medium", assignee: "Nandita",
    comments: [],
  },
  {
    id: 3, issueId: "GRP-3003", title: "Notification emails delayed by 10 min",
    status: "Open", priority: "Medium", assignee: "Priya",
    comments: [
      {
        id: 1, author: "Rahul", text: "Checked the queue, backlog is growing.", time: "1 day ago",
        replies: [
          { id: 1, author: "Priya", text: "@Priya can you take a look today?", time: "20 hours ago" },
        ],
      },
    ],
  },
];

const statusColor = { Open: "#22c55e", "In Progress": "#f59e0b", Closed: "#6b7280" };
const priorityColor = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };

function Pill({ text, color }) {
  return (
    <span style={{
      display: "inline-block", fontSize: "0.72rem", fontWeight: 700, color: "#fff",
      background: color, padding: "0.2rem 0.6rem", borderRadius: "4px",
    }}>
      {text}
    </span>
  );
}

function MyGroupIssues() {
  const { user } = useAuth();
  const [issues, setIssues] = useState(initialIssues);
  const [searchTerm, setSearchTerm] = useState("");
  const [openCommentsFor, setOpenCommentsFor] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [replyingToCommentId, setReplyingToCommentId] = useState(null);
  const [replyText, setReplyText] = useState("");

  const filteredIssues = issues.filter((issue) =>
    issue.issueId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeIssue = issues.find((i) => i.id === openCommentsFor);

  function totalCommentCount(issue) {
    return issue.comments.reduce((sum, c) => sum + 1 + c.replies.length, 0);
  }

  function handleAddComment() {
    if (!newComment.trim()) return;
    setIssues(issues.map((issue) =>
      issue.id === openCommentsFor
        ? {
            ...issue,
            comments: [
              ...issue.comments,
              { id: Date.now(), author: user?.name || "You", text: newComment, time: "just now", replies: [] },
            ],
          }
        : issue
    ));
    setNewComment("");
  }

  function startReply(commentId, assigneeName) {
    setReplyingToCommentId(commentId);
    setReplyText(`@${assigneeName} `);
  }

  function cancelReply() {
    setReplyingToCommentId(null);
    setReplyText("");
  }

  function handleAddReply(commentId) {
    if (!replyText.trim()) return;
    setIssues(issues.map((issue) =>
      issue.id === openCommentsFor
        ? {
            ...issue,
            comments: issue.comments.map((c) =>
              c.id === commentId
                ? {
                    ...c,
                    replies: [
                      ...c.replies,
                      { id: Date.now(), author: user?.name || "You", text: replyText, time: "just now" },
                    ],
                  }
                : c
            ),
          }
        : issue
    ));
    cancelReply();
  }

  function handleDeleteComment(commentId) {
    setIssues(issues.map((issue) =>
      issue.id === openCommentsFor
        ? { ...issue, comments: issue.comments.filter((c) => c.id !== commentId) }
        : issue
    ));
  }

  function handleDeleteReply(commentId, replyId) {
    setIssues(issues.map((issue) =>
      issue.id === openCommentsFor
        ? {
            ...issue,
            comments: issue.comments.map((c) =>
              c.id === commentId
                ? { ...c, replies: c.replies.filter((r) => r.id !== replyId) }
                : c
            ),
          }
        : issue
    ));
  }

  return (
    <div>
      <div style={{ marginBottom: "1rem" }}>
        <div style={{ fontSize: "0.85rem", color: "#6b7280", marginBottom: "0.2rem" }}>Dashboard / My Group Issues</div>
        <h2 style={{ margin: 0, color: "#1a56a3" }}>My Group Issues</h2>
        <p style={{ margin: "0.25rem 0 0", color: "#6b7280", fontSize: "0.9rem" }}>Visible to everyone in your group</p>
      </div>

      <input
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search by Issue ID (e.g. GRP-3001)"
        style={{ width: "300px", padding: "0.5rem 0.8rem", borderRadius: "4px", border: "1px solid #d1d5db", marginBottom: "1rem", boxSizing: "border-box" }}
      />

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "6px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
          <thead>
            <tr style={{ background: "#f3f4f6", textAlign: "left" }}>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Issue ID</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Title</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Assignee</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Status</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Priority</th>
              <th style={{ padding: "0.75rem 1rem", color: "#374151" }}>Comments</th>
            </tr>
          </thead>
          <tbody>
            {filteredIssues.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: "1.5rem", textAlign: "center", color: "#6b7280" }}>
                  No issues match that Issue ID.
                </td>
              </tr>
            )}
            {filteredIssues.map((issue) => (
              <tr key={issue.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                <td style={{ padding: "0.75rem 1rem", color: "#2f7ddb", fontWeight: 600 }}>{issue.issueId}</td>
                <td style={{ padding: "0.75rem 1rem", color: "#111827" }}>{issue.title}</td>
                <td style={{ padding: "0.75rem 1rem", color: "#374151" }}>{issue.assignee}</td>
                <td style={{ padding: "0.75rem 1rem" }}><Pill text={issue.status} color={statusColor[issue.status]} /></td>
                <td style={{ padding: "0.75rem 1rem" }}><Pill text={issue.priority} color={priorityColor[issue.priority]} /></td>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <button
                    onClick={() => setOpenCommentsFor(issue.id)}
                    style={{ background: "#5aa0e8", color: "#fff", border: "none", borderRadius: "4px", padding: "0.35rem 0.7rem", fontSize: "0.8rem", cursor: "pointer" }}
                  >
                    💬 {totalCommentCount(issue)}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activeIssue && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ background: "#fff", borderRadius: "8px", padding: "1.5rem", width: "460px", maxHeight: "82vh", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.25rem" }}>
              <div>
                <div style={{ fontSize: "0.78rem", color: "#2f7ddb", fontWeight: 600 }}>{activeIssue.issueId}</div>
                <h3 style={{ margin: "0.2rem 0 0", color: "#1a56a3" }}>{activeIssue.title}</h3>
                <p style={{ margin: "0.2rem 0 0", fontSize: "0.8rem", color: "#6b7280" }}>Assigned to <strong>{activeIssue.assignee}</strong></p>
              </div>
              <button onClick={() => { setOpenCommentsFor(null); cancelReply(); }} style={{ border: "none", background: "transparent", fontSize: "1.2rem", cursor: "pointer" }}>✕</button>
            </div>

            <div style={{ flex: 1, overflowY: "auto", margin: "1rem 0", display: "flex", flexDirection: "column", gap: "0.9rem" }}>
              {activeIssue.comments.length === 0 && (
                <p style={{ color: "#6b7280", fontSize: "0.88rem" }}>No comments yet — be the first to add one.</p>
              )}
              {activeIssue.comments.map((c) => (
                <div key={c.id}>
                  <div style={{ background: "#f9fafb", borderRadius: "6px", padding: "0.6rem 0.8rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.2rem" }}>
                      <span style={{ fontWeight: 600, fontSize: "0.85rem", color: "#111827" }}>{c.author}</span>
                      <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>{c.time}</span>
                    </div>
                    <p style={{ margin: "0 0 0.4rem", fontSize: "0.88rem", color: "#374151" }}>{c.text}</p>
                    <div style={{ display: "flex", gap: "0.8rem" }}>
                      <button
                        onClick={() => startReply(c.id, activeIssue.assignee)}
                        style={{ border: "none", background: "transparent", color: "#2f7ddb", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", padding: 0 }}
                      >
                        Reply
                      </button>
                      <button
                        onClick={() => handleDeleteComment(c.id)}
                        style={{ border: "none", background: "transparent", color: "#ef4444", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", padding: 0 }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {c.replies.length > 0 && (
                    <div style={{ marginLeft: "1.5rem", marginTop: "0.5rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      {c.replies.map((r) => (
                        <div key={r.id} style={{ background: "#eef2ff", borderRadius: "6px", padding: "0.5rem 0.7rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.15rem" }}>
                            <span style={{ fontWeight: 600, fontSize: "0.8rem", color: "#111827" }}>{r.author}</span>
                            <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>{r.time}</span>
                          </div>
                          <p style={{ margin: "0 0 0.3rem", fontSize: "0.85rem", color: "#374151" }}>{r.text}</p>
                          <button
                            onClick={() => handleDeleteReply(c.id, r.id)}
                            style={{ border: "none", background: "transparent", color: "#ef4444", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", padding: 0 }}
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {replyingToCommentId === c.id && (
                    <div style={{ marginLeft: "1.5rem", marginTop: "0.5rem", display: "flex", gap: "0.4rem" }}>
                      <input
                        autoFocus
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleAddReply(c.id)}
                        style={{ flex: 1, padding: "0.45rem 0.6rem", borderRadius: "4px", border: "1px solid #d1d5db", fontSize: "0.85rem", boxSizing: "border-box" }}
                      />
                      <button onClick={() => handleAddReply(c.id)} style={{ background: "#2f7ddb", color: "#fff", border: "none", borderRadius: "4px", padding: "0.45rem 0.8rem", fontSize: "0.8rem", cursor: "pointer" }}>
                        Send
                      </button>
                      <button onClick={cancelReply} style={{ background: "#fff", color: "#374151", border: "1px solid #d1d5db", borderRadius: "4px", padding: "0.45rem 0.7rem", fontSize: "0.8rem", cursor: "pointer" }}>
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                placeholder="Add a comment..."
                style={{ flex: 1, padding: "0.55rem 0.7rem", borderRadius: "4px", border: "1px solid #d1d5db", boxSizing: "border-box" }}
              />
              <button onClick={handleAddComment} style={{ background: "#2f7ddb", color: "#fff", border: "none", borderRadius: "4px", padding: "0.55rem 1rem", cursor: "pointer" }}>
                Post
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyGroupIssues;