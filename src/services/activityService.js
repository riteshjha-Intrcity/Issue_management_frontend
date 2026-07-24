import api from "../api/axios";

export const getActivities = (issueId) =>
  api.get(`/activities/issues/${issueId}`);