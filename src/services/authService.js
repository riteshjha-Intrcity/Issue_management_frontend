import api from "../api/axios";

export const CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  import.meta.env.VITE_CLIENT_ID ||
  "";

export const DEFAULT_USER = null;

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
      // ignore
    }
  }

  return null;
}

export async function loginWithGoogle(googleToken) {
  const endpoints = [
    "/auth/google",
    "/api/auth/google",
    "/auth/login",
    "/login",
    "/api/login",
  ];

  let lastError = null;

  for (const endpoint of endpoints) {
    try {
      const payload = {
        token: googleToken,
        id_token: googleToken,
        credential: googleToken,
        client_id: CLIENT_ID,
      };
      const res = await api.post(endpoint, payload);
      const user = res.data?.user || res.data;
      if (user && typeof user === "object") {
        const loggedInUser = {
          id: user.id || 1,
          name: user.name || user.full_name || "User",
          email: user.email || "",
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
      if (err.response && [400, 401, 403, 422].includes(err.response.status)) {
        throw err;
      }
    }
  }

  const err = lastError || new Error("Google authentication failed.");
  if (!err.response) {
    err.response = {
      data: { detail: "Unable to complete Google authentication with server." },
    };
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