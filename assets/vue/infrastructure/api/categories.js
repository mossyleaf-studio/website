import { useApi } from '../useApi.js';

const CATEGORIES = '/api/admin/categories';

const api = useApi();

export const loadCategories = (target) => api.load(CATEGORIES, target);
export const labelCategory = (id, body) => api.put(`${CATEGORIES}/${id}`, body);
export const orderCategories = (ids) => api.put(`${CATEGORIES}/order`, { ids });
