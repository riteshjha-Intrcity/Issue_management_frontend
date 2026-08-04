import { searchCrewUsers } from "../services/crewUserService";

const userCache = new Map();
let loadingPromise = null;

function normalizeMemberCandidate(raw) {
  const id = raw?.id ?? raw?.user_id ?? raw?.employee_id ?? raw?.employeeId;
  if (id == null || id === "") return null;

  return {
    id: Number.isFinite(Number(id)) ? Number(id) : String(id),
    name: raw?.name || raw?.full_name || raw?.username || raw?.email || "Crew Member",
    full_name: raw?.full_name || raw?.name || raw?.username || raw?.email || "Crew Member",
    username: raw?.username || "",
    email: raw?.email || "",
    employee_id: raw?.employee_id || raw?.employeeId || raw?.emp_id || "",
    avatar: raw?.avatar || raw?.profile_image || raw?.image || "",
  };
}

export function createMemberLookup() {
  const membersById = new Map();

  return {
    setMembers(list) {
      list.forEach((entry) => {
        const member = normalizeMemberCandidate(entry);
        if (member) membersById.set(String(member.id), member);
      });
    },
    getMember(id) {
      if (id == null || id === "") return null;
      const key = String(id);
      return membersById.get(key) || null;
    },
    getDisplayName(id) {
      if (id == null || id === "") return "Unassigned";
      const member = this.getMember(id);
      if (!member) return `User #${id}`;
      return member.name || member.full_name || member.username || member.email || `User #${id}`;
    },
    getInitials(id) {
      const name = this.getDisplayName(id);
      if (name === "Unassigned") return "?";
      return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase() || "U";
    },
  };
}

export async function ensureCrewUsersLoaded(force = false) {
  if (!force && userCache.size > 0) return userCache;
  if (!force && loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const users = await searchCrewUsers("");
    users.forEach((user) => {
      userCache.set(String(user.id), user);
    });
    return userCache;
  })();

  try {
    return await loadingPromise;
  } finally {
    loadingPromise = null;
  }
}

export async function getMemberDetails(id) {
  if (id == null || id === "") return null;
  const key = String(id);
  if (userCache.has(key)) return userCache.get(key);
  const users = await searchCrewUsers(String(id));
  const match = users.find((user) => String(user.id) === key);
  if (match) {
    userCache.set(key, match);
    return match;
  }
  return null;
}

export async function resolveMemberDisplay(id) {
  if (id == null || id === "") return { name: "Unassigned", initials: "?" };
  const detail = await getMemberDetails(id);
  const name = detail?.name || detail?.full_name || detail?.username || detail?.email || `User #${id}`;
  return {
    name,
    initials: name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U",
  };
}
