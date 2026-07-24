import api from "../api/axios";

export const getAttachments = (issueId) =>
  api.get(`/attachments/issues/${issueId}`);

export const uploadAttachment = (issueId, file, uploadedBy) => {
  const formData = new FormData();

  formData.append("uploaded_by", String(uploadedBy));
  formData.append("file", file);

  return api.post(`/attachments/issues/${issueId}`, formData);
};

export const deleteAttachment = (id) =>
  api.delete(`/attachments/${id}`);

export const downloadAttachment = (id) =>
  api.get(`/attachments/${id}/download`, {
    responseType: "blob",
  });