import { useEffect, useState } from "react";
import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
} from "../../services/commentService";
import { useAuth } from "../../context/AuthContext";

function CommentSection({ issueId }) {
  const { user } = useAuth();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState(null);

  async function loadComments() {
    try {
      setLoading(true);
      const res = await getComments(issueId);
      setComments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComments();
  }, [issueId]);

  async function handleSubmit() {
    if (!text.trim()) return;

    try {
      if (editingId) {
        await updateComment(editingId, { comment: text });
      } else {
        await createComment(issueId, {
          comment: text,
          created_by: user.id,
        });
      }

      setText("");
      setEditingId(null);
      loadComments();
    } catch (err) {
      console.error(err);
      alert("Unable to save comment.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete comment?")) return;

    try {
      await deleteComment(id);
      loadComments();
    } catch (err) {
      console.error(err);
      alert("Unable to delete comment.");
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">Comments</div>
        <div className="card-content">
          <div style={{ color: "var(--text-secondary)" }}>Loading comments...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">Comments</div>
      <div className="card-content">
        {/* Comment Input */}
        <div style={{ marginBottom: "24px" }}>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a comment..."
            style={{
              marginBottom: "12px",
              resize: "vertical",
            }}
          />

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              onClick={handleSubmit}
              className="button button-primary"
              style={{ width: "auto", padding: "10px 24px" }}
            >
              {editingId ? "Update Comment" : "Add Comment"}
            </button>
          </div>
        </div>

        {/* Comments List */}
        {comments.length === 0 ? (
          <div style={{
            color: "var(--text-secondary)",
            textAlign: "center",
            padding: "40px 0",
          }}>
            No comments yet.
          </div>
        ) : (
          <div>
            {comments.map((comment) => {
              const canEdit = user?.id === comment.created_by;

              return (
                <div key={comment.id} className="comment-item">
                  <div className="comment-header">
                    <div>
                      <div className="comment-author">
                        {comment.created_by_name || comment.created_by}
                      </div>
                      <div className="comment-time">
                        {new Date(comment.created_at).toLocaleString()}
                      </div>
                    </div>

                    {canEdit && (
                      <div className="comment-actions">
                        <button
                          onClick={() => {
                            setEditingId(comment.id);
                            setText(comment.comment);
                          }}
                          className="button"
                          style={{ fontSize: "var(--font-size-sm)", padding: "4px 8px" }}
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(comment.id)}
                          className="button button-danger"
                          style={{ fontSize: "var(--font-size-sm)", padding: "4px 8px" }}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="comment-text">{comment.comment}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default CommentSection;