import { useState, useEffect, useCallback } from "react";
import { getIssues } from "../services/issueService";
import { getGroups } from "../services/groupService";
import { getUsers } from "../services/userService";
import { useNavigate } from "react-router-dom";
import "../components/admin/adminIssues.css";
import StatusDonutChart from "../components/admin/StatusDonutChart";
import InsightChart from "../components/shared/InsightChart";

// ============================================================
// Metadata
// ============================================================

const STATUS_META = {
  open: { label: "Open", color: "#2f8a4e" },
  in_progress: { label: "In Progress", color: "#b7791f" },
  resolved: { label: "Resolved", color: "#2f7ddb" },
  reopened: { label: "Reopened", color: "#8e44ad" },
  closed: { label: "Closed", color: "#6b7280" },
};

const PRIORITY_META = {
  critical: { label: "Critical", color: "#7a0d0d" },
  high: { label: "High", color: "#c0392b" },
  medium: { label: "Medium", color: "#b7791f" },
  low: { label: "Low", color: "#2f8a4e" },
};

function metaFor(table, rawValue) {
  if (!rawValue) return { label: "—", color: "#9ca3af" };
  const key = String(rawValue).toLowerCase();
  if (table[key]) return table[key];
  const label = key
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  return { label, color: "#9ca3af" };
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

// ============================================================
// Icons (inline SVG)
// ============================================================

function IconSearch(props) {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" {...props}>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function IconClipboard(props) {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" {...props}>
      <rect x="6" y="4" width="12" height="17" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 4V3.5A1.5 1.5 0 0110.5 2h3A1.5 1.5 0 0115 3.5V4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 11h6M9 15h6M9 7h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconArrowRight(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconArrowLeft(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconUsers(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M13 19.5c.7-1.8 2.5-3 4.5-3 2.2 0 4.1 1.4 4.8 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconGlobe(props) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" {...props}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2 12h20M12 2a9.8 9.8 0 0 1 0 20" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

// ============================================================
// Small shared components
// ============================================================

function Tag({ text, color }) {
  return (
    <span className="issue-tag" style={{ "--tag-color": color }}>
      <span className="issue-tag-dot" />
      <span>{text}</span>
    </span>
  );
}

function Spinner() {
  return <span className="loading-spinner" />;
}

function StatCard({ label, value, color, active, onClick }) {
  return (
    <button
      type="button"
      className={`stat-card${active ? " active" : ""}`}
      style={{ "--stat-color": color }}
      onClick={onClick}
    >
      <span className="stat-card-num">{value}</span>
      <span className="stat-card-label">{label}</span>
    </button>
  );
}

const PAGE_SIZE = 15;

/* ============================================================
   GROUPS LIST VIEW (Admin drill-down level 1)
============================================================ */

function GroupsListView({ onSelectGroup, onSelectIndividual, onSelectAllIssues, groupStats, systemStats }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getGroups()
      .then((res) => {
        if (!cancelled) {
          setGroups(res.data || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredGroups = groups.filter((g) =>
    (g.name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getGroupHealth = (groupId) => {
    const stats = groupStats[groupId] || { open: 0, in_progress: 0, critical: 0 };
    const total = Object.values(stats).reduce((a, b) => a + b, 0);
    if (total === 0) return "healthy";
    if (stats.critical > 0) return "critical";
    if (stats.open > 5 || stats.in_progress > 10) return "warning";
    return "healthy";
  };

  return (
    <div className="groups-view">
      <div className="issues-page-header">
        <div>
          <h1>Admin Issues</h1>
          <p>View issues assigned to groups and individual team members.</p>
        </div>
      </div>

      <div className="admin-hero">
        <div className="admin-hero-card primary">
          <span className="hero-badge">Admin command center</span>
          <h2>Monitor delivery health with a sharper, more executive view.</h2>
          <p>Spot risks, highlight urgency, and keep every team aligned from one premium workspace.</p>
          <div className="hero-pills">
            <span className="hero-pill">Live issue health</span>
            <span className="hero-pill">Critical queue</span>
            <span className="hero-pill">Cross-team visibility</span>
          </div>
        </div>

        <div className="admin-hero-card secondary">
          <div className="hero-mini-grid">
            <div className="hero-mini-tile">
              <span className="hero-mini-label">Critical</span>
              <strong>{systemStats.critical || 0}</strong>
            </div>
            <div className="hero-mini-tile">
              <span className="hero-mini-label">Open</span>
              <strong>{systemStats.open || 0}</strong>
            </div>
            <div className="hero-mini-tile">
              <span className="hero-mini-label">Resolved</span>
              <strong>{systemStats.resolved || 0}</strong>
            </div>
            <div className="hero-mini-tile">
              <span className="hero-mini-label">Teams</span>
              <strong>{Object.keys(groupStats).length}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="overview-panel">
        <StatusDonutChart
          segments={[
            { label: "Open", value: systemStats.open || 0, color: "#1f6fd6" },
            { label: "In Progress", value: systemStats.in_progress || 0, color: "#b7791f" },
            { label: "Resolved", value: systemStats.resolved || 0, color: "#2f7ddb" },
            { label: "Closed", value: systemStats.closed || 0, color: "#6b7280" },
          ]}
        />
        <div className="overview-kpis">
          <div className="kpi-tile">
            <span className="kpi-value">{systemStats.total || 0}</span>
            <span className="kpi-label">Total issues</span>
          </div>
          <div className="kpi-tile kpi-critical">
            <span className="kpi-value">{systemStats.critical || 0}</span>
            <span className="kpi-label">Critical</span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-value">{systemStats.individual || 0}</span>
            <span className="kpi-label">Individual</span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-value">{Object.keys(groupStats).length}</span>
            <span className="kpi-label">Groups</span>
          </div>
        </div>
      </div>

      <div className="toolbar-search-bar">
        <IconSearch className="toolbar-search-icon" />
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search groups name..."
          className="group-search-input"
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", margin: "16px 0" }}>
        <InsightChart
          title="Delivery health"
          data={[
            { label: "Open", value: systemStats.open || 0, color: "#2563eb" },
            { label: "In progress", value: systemStats.in_progress || 0, color: "#f59e0b" },
            { label: "Resolved", value: systemStats.resolved || 0, color: "#16a34a" },
            { label: "Closed", value: systemStats.closed || 0, color: "#64748b" },
          ]}
        />
        <div style={{ background: "#ffffff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #e5e7eb" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#0f766e", textTransform: "uppercase", letterSpacing: "0.08em" }}>Executive summary</div>
          <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ padding: "8px 10px", borderRadius: "10px", background: "#f8fafc" }}>Teams under pressure: {Object.keys(groupStats).length}</div>
            <div style={{ padding: "8px 10px", borderRadius: "10px", background: "#f8fafc" }}>Critical issues needing attention: {systemStats.critical || 0}</div>
            <div style={{ padding: "8px 10px", borderRadius: "10px", background: "#f8fafc" }}>Ungrouped tickets: {systemStats.individual || 0}</div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="table-loading" style={{ padding: "100px 60px" }}>
          <Spinner />
          <span>Loading groups...</span>
        </div>
      )}

      {!loading && (
        <div className="groups-grid">
          {/* View All Issues Card — now a pure nav entry; numbers live in the overview panel above */}
          <div
            className="group-card special-card all-issues quick-view-card"
            onClick={onSelectAllIssues}
            title="View all issues across the system"
          >
            <div className="group-header">
              <div>
                <h3>All Issues</h3>
                <p className="group-id">System-wide view across every team and assignment</p>
              </div>
              <div className="card-icon">
                <IconGlobe />
              </div>
            </div>
            <div className="group-card-hint">Best for broad oversight and executive review</div>
            <div className="group-footer">
              <span className="view-issues-link">
                Open system-wide view <IconArrowRight />
              </span>
            </div>
          </div>

          {/* Individual Issues Card */}
          <div
            className="group-card special-card individual quick-view-card"
            onClick={onSelectIndividual}
            title="View issues assigned to individuals without a group"
          >
            <div className="group-header">
              <div>
                <h3>Individual Issues</h3>
                <p className="group-id">Tickets not attached to a group, handled individually</p>
              </div>
              <div className="card-icon">
                <IconUsers />
              </div>
            </div>
            <div className="group-card-hint">Best for personal ownership and ungrouped work</div>
            <div className="group-footer">
              <span className="view-issues-link">
                Open individual view <IconArrowRight />
              </span>
            </div>
          </div>

          {/* Group Cards */}
          {filteredGroups.length > 0 ? (
            filteredGroups.map((group) => {
              const stats = groupStats[group.id] || {};
              const totalIssues = Object.values(stats).reduce((a, b) => a + b, 0);

              return (
  <div
    key={group.id}
    className="group-card modern-card"
    onClick={() => onSelectGroup(group.id, group.name)}
  >
    <div className="modern-card-header">
      <div>
        <div className="t-caption">
          TEAM
        </div>

        <h3 className="t-display-sm">
          {group.name}
        </h3>
      </div>

      <span className="ds-id">
        #{group.id}
      </span>
    </div>

    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        marginTop: "24px",
      }}
    >
      <div className="ds-metric">
        <span className="ds-metric-num">
          {totalIssues}
        </span>
        <span className="ds-metric-lbl">
          ACTIVE ISSUES
        </span>
      </div>
    </div>

    <div
      style={{
        display: "flex",
        gap: "8px",
        flexWrap: "wrap",
        marginTop: "20px",
      }}
    >
      <span className="ds-badge ds-badge-open">
        <span className="ds-dot"></span>
        {stats.open || 0} Open
      </span>

      <span className="ds-badge ds-badge-progress">
        <span className="ds-dot"></span>
        {stats.in_progress || 0} Progress
      </span>

      <span className="ds-pri-badge ds-pri-critical">
        <span className="ds-bars">
          <span className="on"></span>
          <span className="on"></span>
          <span className="on"></span>
          <span className="on"></span>
        </span>
        {stats.critical || 0} Critical
      </span>
    </div>

    <div
      style={{
        marginTop: "24px",
        paddingTop: "16px",
        borderTop: "1px solid #edf0f4",
      }}
    >
      <button className="ds-btn ds-btn-secondary">
        View Issues →
      </button>
    </div>
  </div>
);
            })
          ) : (
            !loading && searchTerm && (
              <div className="empty-state" style={{ gridColumn: "1 / -1" }}>
                <IconClipboard className="empty-icon" />
                <h3>No matching groups found</h3>
                <p>Try searching with a different name.</p>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ISSUES LIST VIEW (Admin drill-down level 2)
============================================================ */

function IssuesListView({ groupId, groupName, onBack, onSelectIssue, filterGroupId = null }) {
  const [issues, setIssues] = useState([]);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [usersById, setUsersById] = useState({});
  const [groupsById, setGroupsById] = useState({});

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getUsers(),
      getGroups(),
    ])
      .then(([usersRes, groupsRes]) => {
        if (cancelled) return;
        const userMap = {};
        (usersRes.data || []).forEach((u) => {
          userMap[u.id] = u;
        });
        setUsersById(userMap);

        const groupMap = {};
        (groupsRes.data || []).forEach((g) => {
          groupMap[g.id] = g;
        });
        setGroupsById(groupMap);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        search: searchTerm || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        page,
        size: PAGE_SIZE,
        sort_by: "created_at",
        sort_order: "desc",
      };

      // Handle different filter types
      if (filterGroupId === "individual") {
        // Only issues WITHOUT a group (group_id is null)
        params.group_id = null;
      } else if (filterGroupId === "all") {
        // Show all issues - no group_id filter
      } else if (filterGroupId) {
        // Show issues for specific group
        params.group_id = filterGroupId;
      }

      const res = await getIssues(params);

      // If filtering for individual issues, manually filter to only those without group_id
      if (filterGroupId === "individual") {
        const filteredItems = res.data.items.filter(item => !item.group_id);
        setIssues(filteredItems);
        setTotal(filteredItems.length);
      } else {
        setIssues(res.data.items);
        setTotal(res.data.total);
      }
    } catch (err) {
      setError("Couldn't load issues. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter, priorityFilter, page, filterGroupId]);

  const fetchCounts = useCallback(async () => {
    try {
      const params = {
        page: 1,
        size: 1000,
      };

      // Handle different filter types
      if (filterGroupId === "individual") {
        // Only issues WITHOUT a group
        params.group_id = null;
      } else if (filterGroupId === "all") {
        // Show all issues - no group_id filter
      } else if (filterGroupId) {
        // Show issues for specific group
        params.group_id = filterGroupId;
      }

      const res = await getIssues(params);
      let items = res.data.items || [];

      // If filtering for individual issues, manually filter to only those without group_id
      if (filterGroupId === "individual") {
        items = items.filter(item => !item.group_id);
      }

      const counts = {};
      items.forEach((i) => {
        counts[i.status] = (counts[i.status] || 0) + 1;
      });
      setStatusCounts(counts);
    } catch {
      //
    }
  }, [filterGroupId]);

  useEffect(() => {
    const t = setTimeout(fetchIssues, 300);
    return () => clearTimeout(t);
  }, [fetchIssues]);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, priorityFilter]);

  function userName(id) {
    if (id == null) return "Unassigned";
    const u = usersById[id];
    return u?.name || u?.full_name || u?.username || `User #${id}`;
  }

  function getGroupName(id) {
    if (id == null) return "—";
    const g = groupsById[id];
    return g?.name || `Group #${id}`;
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilterCount = [statusFilter, priorityFilter].filter(Boolean).length;
  const allCount = Object.values(statusCounts).reduce((a, b) => a + b, 0);
  const scopeLabel =
    filterGroupId === "all"
      ? "System-wide"
      : filterGroupId === "individual"
      ? "Individual-only"
      : "Scoped";
  const searchPlaceholder = filterGroupId === "individual" ? "Search ungrouped issues..." : "Search by title...";
  const scopeDescription =
    filterGroupId === "all"
      ? "This view surfaces every issue across teams and individual assignments."
      : filterGroupId === "individual"
      ? "This view isolates issues that are not attached to any group."
      : "Review this scope with urgency, priority, and context at a glance.";

  return (
    <div className="issues-page">
      <div className="issues-page-header">
        <div>
          <button className="back-link" onClick={onBack}>
            <IconArrowLeft /> Back to Admin Issues
          </button>
          <div className="issues-breadcrumb">
            <span>Admin Issues</span>
            <span className="breadcrumb-sep">/</span>
            <span className="breadcrumb-current">{groupName}</span>
          </div>
          <h1>{groupName}</h1>
          <p>View and manage issues in this scope with clearer ownership context.</p>
        </div>
      </div>

      <div className="scope-banner">
        <span className="scope-banner-pill">{scopeLabel}</span>
        <span>{scopeDescription}</span>
      </div>

      <div className="issues-hero-strip">
        <div className="issues-hero-chip">{scopeLabel} view</div>
        <div>
          <strong>{groupName}</strong>
          <div>{scopeDescription}</div>
        </div>
      </div>

      <div className="issues-stats">
        <StatCard
          label="All"
          value={allCount}
          color="#1f6fd6"
          active={statusFilter === ""}
          onClick={() => setStatusFilter("")}
        />
        {Object.entries(STATUS_META).map(([k, v]) => (
          <StatCard
            key={k}
            label={v.label}
            value={statusCounts[k] || 0}
            color={v.color}
            active={statusFilter === k}
            onClick={() => setStatusFilter(statusFilter === k ? "" : k)}
          />
        ))}
      </div>

      <div className="issues-toolbar">
        <div className="toolbar-search">
          <IconSearch className="toolbar-search-icon" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={searchPlaceholder}
          />
        </div>

        <div className="toolbar-select">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-select">
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All Priorities</option>
            {Object.entries(PRIORITY_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        {activeFilterCount > 0 && (
          <button
            className="toolbar-clear"
            onClick={() => {
              setStatusFilter("");
              setPriorityFilter("");
            }}
          >
            Clear filters
          </button>
        )}

        <div className="toolbar-count">
          <strong>{total}</strong> issue{total === 1 ? "" : "s"}
        </div>
      </div>

      {error && <div className="issues-error">{error}</div>}

      <div className="issues-table-wrapper">
        <table className="issues-table">
          <thead>
            <tr>
              <th width="80">#</th>
              <th>Summary</th>
              {filterGroupId === "all" && <th width="120">Group</th>}
              <th width="150">Assignee</th>
              <th width="130">Priority</th>
              <th width="130">Status</th>
              <th width="120">Created</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={filterGroupId === "all" ? 7 : 6}>
                  <div className="table-loading">
                    <Spinner />
                    <span>Loading issues...</span>
                  </div>
                </td>
              </tr>
            )}

            {!loading && issues.length === 0 && (
              <tr>
                <td colSpan={filterGroupId === "all" ? 7 : 6}>
                  <div className="empty-state">
                    <IconClipboard className="empty-icon" />
                    <h3>No issues found</h3>
                    <p>Try changing your filters or search.</p>
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              issues.map((issue) => {
                const status = metaFor(STATUS_META, issue.status);
                const priority = metaFor(PRIORITY_META, issue.priority);

                return (
                  <tr key={issue.id} onClick={() => {
                    onSelectIssue(issue.id);
                  }} className="issue-row">
                    <td>
                      <span className="issue-id">#{issue.id}</span>
                    </td>
                    <td>
                      <div className="issue-summary">
                        <div className="issue-title">{issue.title}</div>
                        {issue.description && (
                          <div className="issue-description">
                            {issue.description.length > 80
                              ? issue.description.substring(0, 80) + "..."
                              : issue.description}
                          </div>
                        )}
                      </div>
                    </td>
                    {filterGroupId === "all" && (
                      <td>
                        <span className="group-cell">{getGroupName(issue.group_id)}</span>
                      </td>
                    )}
                    <td>
                      <div className="assignee-cell">
                        <span className="assignee-avatar">
                          {issue.assignee_id ? userName(issue.assignee_id).charAt(0).toUpperCase() : "?"}
                        </span>
                        <span className="assignee-name">
                          {issue.assignee_id ? userName(issue.assignee_id) : "Unassigned"}
                        </span>
                      </div>
                    </td>
                    <td>
                      <Tag text={priority.label} color={priority.color} />
                    </td>
                    <td>
                      <Tag text={status.label} color={status.color} />
                    </td>
                    <td>
                      <span className="issue-created">{formatDate(issue.created_at)}</span>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <div className="issues-footer">
        <div>
          {!loading && issues.length > 0 ? (
            <>
              Showing <strong>{issues.length}</strong> of <strong>{total}</strong> issues
            </>
          ) : (
            <span>&nbsp;</span>
          )}
        </div>
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ROOT ADMIN COMPONENT
============================================================ */

function AdminIssues() {
  const navigate = useNavigate();
  const [view, setView] = useState("groups"); // groups | issues
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [selectedGroupName, setSelectedGroupName] = useState(null);
  const [groupStats, setGroupStats] = useState({});
  const [systemStats, setSystemStats] = useState({});

  // Calculate all stats on mount
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getGroups(),
      getIssues({ page: 1, size: 10000 }),
    ])
      .then(([groupsRes, issuesRes]) => {
        if (cancelled) return;

        const stats = {};
        const groups = groupsRes.data || [];
        const issues = issuesRes.data.items || [];

        let sysTotal = 0;
        let sysCritical = 0;
        let sysOpen = 0;
        let sysInProgress = 0;
        let sysResolved = 0;
        let sysClosed = 0;
        let individualCount = 0;
        let individualCritical = 0;

        // Initialize group stats
        groups.forEach((g) => {
          stats[g.id] = {
            open: 0,
            in_progress: 0,
            critical: 0,
          };
        });

        // Process issues
        issues.forEach((issue) => {
          sysTotal += 1;
          if (issue.priority === "critical") sysCritical += 1;
          if (issue.status === "open" || issue.status === "reopened") sysOpen += 1;
          if (issue.status === "in_progress") sysInProgress += 1;
          if (issue.status === "resolved") sysResolved += 1;
          if (issue.status === "closed") sysClosed += 1;

          // Count group issues
          if (issue.group_id && stats[issue.group_id]) {
            if (issue.status === "open" || issue.status === "reopened") {
              stats[issue.group_id].open += 1;
            }
            if (issue.status === "in_progress") {
              stats[issue.group_id].in_progress += 1;
            }
            if (issue.priority === "critical") {
              stats[issue.group_id].critical += 1;
            }
          } else if (!issue.group_id) {
            // Count individual issues (not assigned to any group)
            individualCount += 1;
            if (issue.priority === "critical") {
              individualCritical += 1;
            }
          }
        });

        setGroupStats(stats);
        setSystemStats({
          total: sysTotal,
          critical: sysCritical,
          open: sysOpen,
          in_progress: sysInProgress,
          resolved: sysResolved,
          closed: sysClosed,
          individual: individualCount,
          individualCritical: individualCritical,
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectGroup = (groupId, groupName) => {
    setSelectedGroupId(groupId);
    setSelectedGroupName(groupName);
    setView("issues");
  };

  const handleSelectIndividual = () => {
    setSelectedGroupId("individual");
    setSelectedGroupName("Individual Issues");
    setView("issues");
  };

  const handleSelectAllIssues = () => {
    setSelectedGroupId("all");
    setSelectedGroupName("All Issues");
    setView("issues");
  };

  const handleSelectIssue = (issueId) => {
    navigate(`/dashboard/issues/${issueId}`);
  };

  const handleBackToGroups = () => {
    setView("groups");
    setSelectedGroupId(null);
    setSelectedGroupName(null);
  };

  if (view === "issues") {
    return (
      <IssuesListView
        groupId={selectedGroupId}
        groupName={selectedGroupName}
        onBack={handleBackToGroups}
        onSelectIssue={handleSelectIssue}
        filterGroupId={selectedGroupId}
      />
    );
  }

  return (
    <GroupsListView
      onSelectGroup={handleSelectGroup}
      onSelectIndividual={handleSelectIndividual}
      onSelectAllIssues={handleSelectAllIssues}
      groupStats={groupStats}
      systemStats={systemStats}
    />
  );
}

export default AdminIssues;