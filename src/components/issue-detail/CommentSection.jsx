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
        await updateComment(editingId, {
          comment: text,
        });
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
      <div
        style={{
          background: "#fff",
          padding: 20,
          borderRadius: 8,
          marginBottom: 20,
        }}
      >
        Loading comments...
      </div>
    );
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
      <h3
        style={{
          marginTop: 0,
          marginBottom: 20,
        }}
      >
        Comments
      </h3>

      <textarea
        rows={4}
        value={text}
        onChange={(e) =>
          setText(e.target.value)
        }
        placeholder="Write a comment..."
        style={{
          width: "100%",
          padding: 12,
          resize: "vertical",
          borderRadius: 6,
          border: "1px solid #d1d5db",
          marginBottom: 12,
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: 24,
        }}
      >
        <button
          onClick={handleSubmit}
          style={{
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            padding: "10px 20px",
            cursor: "pointer",
          }}
        >
          {editingId ? "Update Comment" : "Add Comment"}
        </button>
      </div>

      {comments.length === 0 && (
        <div
          style={{
            color: "#6b7280",
            textAlign: "center",
            padding: 30,
          }}
        >
          No comments yet.
        </div>
      )}

      {comments.map((comment) => {
        const canEdit =
          user?.id === comment.created_by;

        return (
          <div
            key={comment.id}
            style={{
              borderTop: "1px solid #f3f4f6",
              padding: "16px 0",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  style={{
                    fontWeight: 600,
                  }}
                >
                  {comment.created_by_name ||
                    comment.created_by}
                </div>

                <div
                  style={{
                    color: "#6b7280",
                    fontSize: 13,
                    marginTop: 4,
                  }}
                >
                  {new Date(
                    comment.created_at
                  ).toLocaleString()}
                </div>
              </div>

              {canEdit && (
                <div
                  style={{
                    display: "flex",
                    gap: 10,
                  }}
                >
                  <button
                    onClick={() => {
                      setEditingId(
                        comment.id
                      );

                      setText(
                        comment.comment
                      );
                    }}
                  >
                    Edit
                  </button>

                  <button
                    style={{
                      color: "red",
                    }}
                    onClick={() =>
                      handleDelete(
                        comment.id
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>

            <div
              style={{
                marginTop: 12,
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
              }}
            >
              {comment.comment}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default CommentSection;