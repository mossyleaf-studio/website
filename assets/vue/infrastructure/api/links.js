import { orderRequests } from '../orderRequests.js';
import { useApi } from '../useApi.js';

const api = useApi();
const url = '/api/admin/links';

export const loadLinks = (target) => api.load(url, target);
export const createLink = (body) => api.post(url, body);
export const updateLink = (id, body) => api.put(`${url}/${id}`, body);
export const deleteLink = (id) => api.del(`${url}/${id}`);
export const linkOrder = orderRequests(url);
