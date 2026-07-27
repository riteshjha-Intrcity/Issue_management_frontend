import { useEffect, useState } from "react";
import { getActivities } from "../../services/activityService";

function ActivityIconRefactored({ type }) {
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
    <div className="activity-icon">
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

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">Activity</div>
        <div className="card-content">
          <div style={{ color: "var(--text-secondary)" }}>Loading activity...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">Activity</div>
      <div className="card-content">
        {activities.length === 0 ? (
          <div style={{
            textAlign: "center",
            color: "var(--text-secondary)",
            padding: "40px 0",
          }}>
            No activity available.
          </div>
        ) : (
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: 0,
          }}>
            {activities.map((activity, index) => (
              <div key={activity.id} className="activity-item">
                <ActivityIconRefactored type={activity.activity_type} />
                <div className="activity-content">
                  <div className="activity-user">
                    {activity.user_name || "System"}
                  </div>
                  <div className="activity-description">
                    {activity.description}
                  </div>

                  {activity.old_value && activity.new_value && (
                    <div className="activity-diff">
                      <strong>From:</strong> {activity.old_value}
                      <br />
                      <strong>To:</strong> {activity.new_value}
                    </div>
                  )}

                  <div className="activity-time">
                    {new Date(activity.created_at).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ActivitySection;