import axios from "axios";

const crewApi = axios.create({
  baseURL: "https://sbadminapi-stage.intrcity.com/api/v1",
  timeout: 15000,
  headers: {
    GdsRakeAuthorization: "RailyatriRY_GDS_AAKvg7IKmFDxtETuZBnS-ukq31m8a2Kn8Se3ADQs6Ig", 
  },
});

function extractCrewUserList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.crew_users)) return payload.crew_users;
  return [];
}

function normalizeCrewUser(rawUser) {
  const rawId = rawUser?.id ?? rawUser?.user_id ?? rawUser?.employee_id ?? rawUser?.employeeId ?? rawUser?.crew_user_id;
  const id = rawId == null || rawId === ""
    ? null
    : Number.isFinite(Number(rawId))
      ? Number(rawId)
      : String(rawId);

  const fallbackName =
    [rawUser?.first_name, rawUser?.last_name].filter(Boolean).join(" ").trim() ||
    rawUser?.full_name ||
    rawUser?.username ||
    rawUser?.email ||
    "Crew Member";

  return {
    id,
    name: rawUser?.name || fallbackName,
    full_name: rawUser?.full_name || rawUser?.name || fallbackName,
    username: rawUser?.username || "",
    email: rawUser?.email || "",
    employee_id: rawUser?.employee_id || rawUser?.employeeId || rawUser?.emp_id || "",
    avatar: rawUser?.avatar || rawUser?.profile_image || rawUser?.image || "",
    raw: rawUser,
  };
}

export async function searchCrewUsers(query = "") {
  const searchValue = (query || "").trim();

  try {
    const response = await crewApi.get("/crew_users", {
      params: { search: searchValue },
    });

    const list = extractCrewUserList(response.data);
    return list.map(normalizeCrewUser).filter((user) => user.id != null);
  } catch (error) {
    console.warn("Crew users API request failed:", error?.message || error);
    return [];
  }
}
