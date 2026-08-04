import { getUsers } from "../services/userService";

const userCache = new Map();
let loadingPromise = null;

function normalizeMemberCandidate(raw) {
  if (!raw) return null;

  const id = raw.id;
  if (id == null || id === "") return null;

  return {
    id: Number.isFinite(Number(id)) ? Number(id) : String(id),
    name: raw.name || "User",
    full_name: raw.name || "User",
    username: "",
    email: raw.email || "",
    employee_id: raw.emp_code || "",
    avatar: "",
  };
}

export function createMemberLookup() {
  const membersById = new Map();

  return {
    setMembers(list) {
      list.forEach((entry) => {
        const member = normalizeMemberCandidate(entry);
        if (member) {
          membersById.set(String(member.id), member);
        }
      });
    },

    getMember(id) {
      if (id == null || id === "") return null;
      return membersById.get(String(id)) || null;
    },

    getDisplayName(id) {
      if (id == null || id === "") return "Unassigned";

      const member = this.getMember(id);

      if (!member) {
        return `User #${id}`;
      }

      return (
        member.name ||
        member.full_name ||
        member.email ||
        `User #${id}`
      );
    },

    getInitials(id) {
      const name = this.getDisplayName(id);

      if (name === "Unassigned") {
        return "?";
      }

      return (
        name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase() || "U"
      );
    },
  };
}

export async function ensureCrewUsersLoaded(force = false) {
  if (!force && userCache.size > 0) {
    return userCache;
  }

  if (!force && loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    const response = await getUsers();
    const users = response.data || [];

    users.forEach((user) => {
      const normalized = normalizeMemberCandidate(user);

      if (normalized) {
        userCache.set(String(normalized.id), normalized);
      }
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
  if (id == null || id === "") {
    return null;
  }

  const key = String(id);

  if (userCache.has(key)) {
    return userCache.get(key);
  }

  const response = await getUsers(key);
  const users = response.data || [];

  const match = users.find(
    (user) => String(user.id) === key
  );

  if (match) {
    const normalized = normalizeMemberCandidate(match);
    userCache.set(key, normalized);
    return normalized;
  }

  return null;
}

export async function resolveMemberDisplay(id) {
  if (id == null || id === "") {
    return {
      name: "Unassigned",
      initials: "?",
    };
  }

  const detail = await getMemberDetails(id);

  const name =
    detail?.name ||
    detail?.full_name ||
    detail?.email ||
    `User #${id}`;

  return {
    name,
    initials:
      name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase() || "U",
  };
}