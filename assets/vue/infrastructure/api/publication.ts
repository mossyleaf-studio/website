import type { Ref } from 'vue';
import type { Publication, Readiness } from '../../domain/contentTypes.ts';
import { useApi } from '../useApi.ts';

const api = useApi();
const url = '/api/admin/publication';
const readinessUrl = '/api/admin/shop/readiness';

export const loadPublication = (target: Ref<Publication | null>) => api.load(url, target);
export const publishSite = (page: string) => api.post<Publication>(url, { page });
export const loadReadiness = (target: Ref<Readiness | null>) => api.load(readinessUrl, target);
export const refreshReadiness = () => api.refresh(readinessUrl);
