import type { Changelog } from '../../domain/contentTypes.ts';
import { useApi } from '../useApi.ts';

export const getChangelog = () => useApi().get<Changelog>('/api/admin/changelog');
