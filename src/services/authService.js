import api from "../api/axios";

export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || import.meta.env.VITE_CLIENT_ID || "";

export const DEFAULT_USER = {
  id: 1,
  name: "Member User",
  email: "user@intrcity.com",
  role: "member",
  group_id: 1,
};

export async function getCurrentUser() {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    try {
      return JSON.parse(storedUser);
    } catch {
      localStorage.removeItem("user");
    }
  }

  const meEndpoints = ["/me", "/users/me", "/auth/me", "/api/me", "/api/v1/me"];
  for (const endpoint of meEndpoints) {
    try {
      const res = await api.get(endpoint);
      if (res.data) {
        localStorage.setItem("user", JSON.stringify(res.data));
        return res.data;
      }
    } catch {
      // try next
    }
  }

  return null;
}

export async function loginUser(credentials) {
  const email = (credentials.email || "").toLowerCase().trim();

  // Validate domain restriction: only @intrcity.com allowed
  if (email && !email.endsWith("@intrcity.com")) {
    const err = new Error("Access restricted: Only @intrcity.com emails are authorized to log in.");
    err.response = { data: { detail: "Access restricted: Only @intrcity.com emails are authorized to log in." } };
    throw err;
  }

  const loginEndpoints = [
    "/auth/login",
    "/login",
    "/token",
    "/login/access-token",
    "/auth/google",
    "/users/login",
    "/api/login",
    "/api/v1/login",
    "/api/v1/auth/login",
  ];

  let lastError = null;

  for (const endpoint of loginEndpoints) {
    try {
      const payload = {
        email,
        username: email,
        password: credentials.password,
        client_id: CLIENT_ID,
      };
      const res = await api.post(endpoint, payload);
      const user = res.data?.user || res.data;
      if (user && typeof user === "object") {
        const loggedInUser = {
          id: user.id || 1,
          name: user.name || user.full_name || email.split("@")[0],
          email: user.email || email,
          role: user.role || "member",
          group_id: user.group_id || 1,
          ...user,
        };
        localStorage.setItem("user", JSON.stringify(loggedInUser));
        if (res.data?.token || res.data?.access_token) {
          localStorage.setItem("token", res.data.token || res.data.access_token);
        }
        return loggedInUser;
      }
    } catch (err) {
      lastError = err;
      // If backend explicitly rejected credentials (400, 401, 403, 422), throw backend error immediately
      if (err.response && [400, 401, 403, 422].includes(err.response.status)) {
        throw err;
      }
    }
  }

  // If all backend endpoints failed, throw error requiring real backend authentication
  const err = lastError || new Error("Authentication failed. Please check your email and password.");
  if (!err.response) {
    err.response = { data: { detail: "Unable to connect to backend server or invalid credentials." } };
  }
  throw err;
}

export async function logoutUser() {
  const logoutEndpoints = ["/logout", "/auth/logout", "/api/logout"];
  for (const endpoint of logoutEndpoints) {
    try {
      await api.post(endpoint);
      break;
    } catch {
      // ignore
    }
  }
  localStorage.removeItem("user");
  localStorage.removeItem("token");
}