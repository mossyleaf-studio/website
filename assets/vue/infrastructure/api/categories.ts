import type { Ref } from 'vue';
import type { Category } from '../../domain/catalogueTypes.ts';
import { useApi } from '../useApi.ts';

const CATEGORIES = '/api/admin/categories';

const api = useApi();

export const loadCategories = (target: Ref<Category[]>) => api.load(CATEGORIES, target);
export const labelCategory = (id: string, body: unknown) => api.put<Category>(`${CATEGORIES}/${id}`, body);
export const orderCategories = (ids: string[]) => api.put<Category[]>(`${CATEGORIES}/order`, { ids });
