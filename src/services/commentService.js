import api from "../api/axios";

export const getComments = (issueId) =>
  api.get(`/comments/issues/${issueId}`);

export const createComment = (issueId, data) =>
  api.post(`/comments/issues/${issueId}`, data);

export const updateComment = (id, data) =>
  api.put(`/comments/${id}`, data);

export const deleteComment = (id) =>
  api.delete(`/comments/${id}`);