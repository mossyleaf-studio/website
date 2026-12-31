import { useApi } from '../useApi.js';

export const getChangelog = () => useApi().get('/api/admin/changelog');
