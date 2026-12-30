import { useApi } from '../useApi.js';

const COLLECTIONS = '/api/admin/collections';

const api = useApi();

export const loadCollections = (target) => api.load(COLLECTIONS, target);
export const labelCollection = (id, body) => api.put(`${COLLECTIONS}/${id}`, body);
export const showCollection = (id) => api.put(`${COLLECTIONS}/${id}/visibility`);
export const hideCollection = (id) => api.del(`${COLLECTIONS}/${id}/visibility`);
export const orderCollections = (ids) => api.put(`${COLLECTIONS}/order`, { ids });
