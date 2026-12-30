import { useApi } from '../useApi.js';

const api = useApi();
const url = '/api/admin/legal-pages';

export const loadLegalPages = (target) => api.load(url, target);
export const updateLegalPage = (kind, body) => api.put(`${url}/${kind}`, body);
