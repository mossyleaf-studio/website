import type { Ref } from 'vue';
import type { LegalPage } from '../../domain/contentTypes.ts';
import { useApi } from '../useApi.ts';

const api = useApi();
const url = '/api/admin/legal-pages';

export const loadLegalPages = (target: Ref<LegalPage[]>) => api.load(url, target);
export const updateLegalPage = (kind: string, body: unknown) => api.put<LegalPage>(`${url}/${kind}`, body);
