import { useState, useEffect, useCallback } from "react";
import { getIssues } from "../services/issueService";
import { getGroups } from "../services/groupService";
import { getUsers } from "../services/userService";
import { useNavigate } from "react-router-dom";
import "../components/admin/adminIssues.css";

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
          <p>View and manage issues assigned across company groups and individuals.</p>
        </div>
      </div>

      {/* Quick Action Overview Strip */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
        <button
          onClick={onSelectAllIssues}
          style={{
            padding: "10px 18px",
            borderRadius: "12px",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            color: "#1e293b",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
          }}
        >
          <IconGlobe size={18} />
          <span>View All System Issues →</span>
        </button>

        <button
          onClick={onSelectIndividual}
          style={{
            padding: "10px 18px",
            borderRadius: "12px",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            color: "#1e293b",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
          }}
        >
          <IconUsers size={18} />
          <span>View Individual Issues →</span>
        </button>
      </div>

      {/* Search Toolbar */}
      <div className="toolbar-search-bar" style={{ marginBottom: "20px" }}>
        <IconSearch className="toolbar-search-icon" />
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search group name..."
          className="group-search-input"
        />
      </div>

      {loading && (
        <div className="table-loading" style={{ padding: "80px 40px" }}>
          <Spinner />
          <span>Loading groups table...</span>
        </div>
      )}

      {!loading && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
            overflow: "hidden",
          }}
        >
          <table className="issues-table" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "12px 16px", width: "80px" }}># ID</th>
                <th style={{ padding: "12px 16px" }}>Group Name</th>
                <th style={{ padding: "12px 16px", width: "140px" }}>Active Issues</th>
                <th style={{ padding: "12px 16px", width: "120px" }}>Open</th>
                <th style={{ padding: "12px 16px", width: "130px" }}>In Progress</th>
                <th style={{ padding: "12px 16px", width: "120px" }}>Critical</th>
                <th style={{ padding: "12px 16px", width: "140px" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredGroups.length > 0 ? (
                filteredGroups.map((group) => {
                  const stats = groupStats[group.id] || {};
                  const totalIssues = Object.values(stats).reduce((a, b) => a + b, 0);

                  return (
                    <tr
                      key={group.id}
                      onClick={() => onSelectGroup(group.id, group.name)}
                      style={{ cursor: "pointer", borderBottom: "1px solid #f1f5f9" }}
                    >
                      <td style={{ padding: "14px 16px", fontWeight: 700, color: "#64748b" }}>
                        #{group.id}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a", fontSize: "14px" }}>
                          {group.name}
                        </div>
                        {group.description && (
                          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                            {group.description}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span style={{ fontWeight: 800, color: "#0f172a", fontSize: "14px" }}>
                          {totalIssues}
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span className="ds-badge ds-badge-open">
                          <span className="ds-dot" />
                          {stats.open || 0} Open
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span className="ds-badge ds-badge-progress">
                          <span className="ds-dot" />
                          {stats.in_progress || 0} Progress
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span className="ds-pri-badge ds-pri-critical">
                          {stats.critical || 0} Critical
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectGroup(group.id, group.name);
                          }}
                          style={{
                            padding: "6px 14px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            color: "#2563eb",
                            fontWeight: 700,
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          View Issues →
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} style={{ padding: "40px", textAlign: "center" }}>
                    <div className="empty-state">
                      <IconClipboard className="empty-icon" />
                      <h3>No matching groups found</h3>
                      <p>Try searching with a different group name.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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

  const parseIssuesResponse = (resData) => {
    if (!resData) return [];
    if (Array.isArray(resData)) return resData;
    if (Array.isArray(resData.items)) return resData.items;
    if (Array.isArray(resData.data)) return resData.data;
    return [];
  };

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

      if (filterGroupId === "individual") {
        params.group_id = null;
      } else if (filterGroupId === "all") {
        // Show all issues
      } else if (filterGroupId) {
        params.group_id = filterGroupId;
      }

      const res = await getIssues(params);
      const items = parseIssuesResponse(res.data);
      const totalCount = res.data?.total !== undefined ? res.data.total : items.length;

      if (filterGroupId === "individual") {
        const filteredItems = items.filter((item) => !item.group_id);
        setIssues(filteredItems);
        setTotal(filteredItems.length);
      } else {
        setIssues(items);
        setTotal(totalCount);
      }
    } catch (err) {
      console.error(err);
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

      if (filterGroupId === "individual") {
        params.group_id = null;
      } else if (filterGroupId === "all") {
        // Show all issues
      } else if (filterGroupId) {
        params.group_id = filterGroupId;
      }

      const res = await getIssues(params);
      let items = parseIssuesResponse(res.data);

      if (filterGroupId === "individual") {
        items = items.filter((item) => !item.group_id);
      }

      const counts = {};
      items.forEach((i) => {
        if (i.status) counts[i.status] = (counts[i.status] || 0) + 1;
      });
      setStatusCounts(counts);
    } catch {
      // ignore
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
        const groups = Array.isArray(groupsRes.data) ? groupsRes.data : groupsRes.data?.items || [];
        const issues = Array.isArray(issuesRes.data) ? issuesRes.data : issuesRes.data?.items || [];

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