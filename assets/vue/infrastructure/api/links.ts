import type { Ref } from 'vue';
import type { Link } from '../../domain/contentTypes.ts';
import { orderRequests } from '../orderRequests.ts';
import { useApi } from '../useApi.ts';

const api = useApi();
const url = '/api/admin/links';

export const loadLinks = (target: Ref<Link[]>) => api.load(url, target);
export const createLink = (body: unknown) => api.post<Link>(url, body);
export const updateLink = (id: string, body: unknown) => api.put<Link>(`${url}/${id}`, body);
export const deleteLink = (id: string) => api.del(`${url}/${id}`);
export const linkOrder = orderRequests<Link>(url);
