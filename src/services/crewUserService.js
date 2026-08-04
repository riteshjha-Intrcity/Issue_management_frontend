




import api from "../api/axios";

export const getUsers = (search = "") =>
  api.get("/users", {
    params: search ? { search } : {},
  });

export const getUser = (id) =>
  api.get(`/users/${id}`);
