import { useApi } from '../useApi.js';

const api = useApi();
const url = '/api/admin/conventions';

export const loadConventions = (target) => api.load(url, target);
export const createConvention = (body) => api.post(url, body);
export const updateConvention = (id, body) => api.put(`${url}/${id}`, body);
export const deleteConvention = (id) => api.del(`${url}/${id}`);
export const showConvention = (id) => api.put(`${url}/${id}/visibility`);
export const hideConvention = (id) => api.del(`${url}/${id}/visibility`);
