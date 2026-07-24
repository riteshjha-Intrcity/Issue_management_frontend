export async function getCurrentUser() {
  // MOCK — pretend this came from the backend via the shared session cookie.
  // Change "role" to "member" to test what a non-admin user sees.
  return Promise.resolve({
    id: 1,
    name: "Nandita",
    group: "Backend Team",
    role: "admin", // "admin" or "member"
  });

  // Real version later:
  // const res = await fetch("/api/me", { credentials: "include" });
  // if (!res.ok) throw new Error("Not authenticated");
  // return res.json();
}