import type { Ref } from 'vue';
import type { Collection } from '../../domain/catalogueTypes.ts';
import { useApi } from '../useApi.ts';

const COLLECTIONS = '/api/admin/collections';

const api = useApi();

export const loadCollections = (target: Ref<Collection[]>) => api.load(COLLECTIONS, target);
export const labelCollection = (id: string, body: unknown) => api.put<Collection>(`${COLLECTIONS}/${id}`, body);
export const showCollection = (id: string) => api.put<Collection>(`${COLLECTIONS}/${id}/visibility`);
export const hideCollection = (id: string) => api.del<Collection>(`${COLLECTIONS}/${id}/visibility`);
export const orderCollections = (ids: string[]) => api.put<Collection[]>(`${COLLECTIONS}/order`, { ids });
