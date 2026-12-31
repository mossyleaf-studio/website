import type { Ref } from 'vue';
import type { Texts } from '../../domain/contentTypes.ts';
import { imageForm } from '../imageForm.ts';
import { useApi } from '../useApi.ts';

const api = useApi();
const url = '/api/admin/texts';
const logoUrl = '/api/admin/logo';

export const loadTexts = (target: Ref<Texts | null>) => api.load(url, target);
export const updateTextSection = (section: string, body: unknown) => api.put<Texts>(`${url}/${section}`, body);
export const uploadLogo = (file: Blob) => api.post<Texts>(logoUrl, imageForm(file));
export const deleteLogo = () => api.del<Texts>(logoUrl);
export const updateFont = (role: string, family: string | null) => api.put<Texts>(`${url}/fonts/${role}`, { family });
export const fetchFontFamilies = () => api.get<{ families: string[] }>('/api/admin/fonts');
