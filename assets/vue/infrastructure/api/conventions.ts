import type { Ref } from 'vue';
import type { Convention } from '../../domain/contentTypes.ts';
import { useApi } from '../useApi.ts';

const api = useApi();
const url = '/api/admin/conventions';

export const loadConventions = (target: Ref<Convention[]>) => api.load(url, target);
export const createConvention = (body: unknown) => api.post<Convention>(url, body);
export const updateConvention = (id: string, body: unknown) => api.put<Convention>(`${url}/${id}`, body);
export const deleteConvention = (id: string) => api.del(`${url}/${id}`);
export const showConvention = (id: string) => api.put<Convention>(`${url}/${id}/visibility`);
export const hideConvention = (id: string) => api.del<Convention>(`${url}/${id}/visibility`);
