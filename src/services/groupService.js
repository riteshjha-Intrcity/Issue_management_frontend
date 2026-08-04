import api from "../api/axios";

export const getGroups = () =>
  api.get("/groups");

export const getGroup = (id) =>
  api.get(`/groups/${id}`);

export const createGroup = (data) =>
  api.post("/groups", data);

export const updateGroup = (id, data) =>
  api.put(`/groups/${id}`, data);

export const deleteGroup = (id) =>
  api.delete(`/groups/${id}`);

export const getMembers = (groupId) =>
  api.get(`/groups/${groupId}/members`);

export const addMember = (groupId, memberId) =>
  api.post(`/groups/${groupId}/members`, {
    member_id: memberId,
  });

export const removeMember = (groupId, memberId) =>
  api.delete(`/groups/${groupId}/members/${memberId}`);