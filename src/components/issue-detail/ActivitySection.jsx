import { useEffect, useState } from "react";

import { getActivities } from "../../services/activityService";

function ActivityIcon({ type }) {
  const icons = {
    issue_created: "🆕",
    status_changed: "🔄",
    priority_changed: "⚡",
    comment_added: "💬",
    attachment_added: "📎",
    assignee_changed: "👤",
    issue_updated: "✏️",
  };

  return (
    <div
      style={{
        width: 38,
        height: 38,
        borderRadius: "50%",
        background: "#eff6ff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 18,
        flexShrink: 0,
      }}
    >
      {icons[type] || "📌"}
    </div>
  );
}

function ActivitySection({ issueId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadActivities() {
    try {
      setLoading(true);

      const res = await getActivities(issueId);

      setActivities(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadActivities();
  }, [issueId]);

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
          marginBottom: 24,
        }}
      >
        Activity
      </h3>

      {loading && <div>Loading activity...</div>}

      {!loading && activities.length === 0 && (
        <div
          style={{
            textAlign: "center",
            color: "#6b7280",
            padding: 30,
          }}
        >
          No activity available.
        </div>
      )}

      {activities.map((activity, index) => (
        <div
          key={activity.id}
          style={{
            display: "flex",
            gap: 16,
            position: "relative",
            paddingBottom: 24,
          }}
        >
          {index !== activities.length - 1 && (
            <div
              style={{
                position: "absolute",
                left: 18,
                top: 38,
                width: 2,
                bottom: 0,
                background: "#e5e7eb",
              }}
            />
          )}

          <ActivityIcon type={activity.activity_type} />

          <div
            style={{
              flex: 1,
            }}
          >
            <div
              style={{
                fontWeight: 600,
                color: "#111827",
              }}
            >
              {activity.user_name || "System"}
            </div>

            <div
              style={{
                marginTop: 4,
                color: "#374151",
                lineHeight: 1.6,
              }}
            >
              {activity.description}
            </div>

            {activity.old_value && activity.new_value && (
              <div
                style={{
                  marginTop: 10,
                  padding: 10,
                  background: "#f9fafb",
                  borderRadius: 6,
                  fontSize: 14,
                }}
              >
                <strong>From:</strong> {activity.old_value}

                <br />

                <strong>To:</strong> {activity.new_value}
              </div>
            )}

            <div
              style={{
                marginTop: 8,
                color: "#9ca3af",
                fontSize: 13,
              }}
            >
              {new Date(
                activity.created_at
              ).toLocaleString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default ActivitySection;