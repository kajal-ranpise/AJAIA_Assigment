import client from './client.js';

export const login = (email, password) => client.post('/auth/login', { email, password }).then((r) => r.data);
export const register = (data) => client.post('/auth/register', data).then((r) => r.data);
export const fetchMe = () => client.get('/auth/me').then((r) => r.data.user);

export const listDocuments = () => client.get('/documents').then((r) => r.data);
export const createDocument = (data = {}) => client.post('/documents', data).then((r) => r.data);
export const getDocument = (id) => client.get(`/documents/${id}`).then((r) => r.data);
export const updateDocument = (id, data) => client.patch(`/documents/${id}`, data).then((r) => r.data);
export const deleteDocument = (id) => client.delete(`/documents/${id}`).then((r) => r.data);

export const importDocument = (file) => {
  const form = new FormData();
  form.append('file', file);
  return client.post('/documents/import', form).then((r) => r.data);
};

export const shareDocument = (id, email, role) =>
  client.post(`/documents/${id}/share`, { email, role }).then((r) => r.data);
export const unshareDocument = (id, userId) =>
  client.delete(`/documents/${id}/share/${userId}`).then((r) => r.data);
