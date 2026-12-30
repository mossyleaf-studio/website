import { useApi } from '../useApi.js';

const api = useApi();
const url = '/api/admin/publication';
const readinessUrl = '/api/admin/shop/readiness';

export const loadPublication = (target) => api.load(url, target);
export const publishSite = (page) => api.post(url, { page });
export const loadReadiness = (target) => api.load(readinessUrl, target);
export const refreshReadiness = () => api.refresh(readinessUrl);
