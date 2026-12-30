import { imageForm } from '../imageForm.js';
import { useApi } from '../useApi.js';

const api = useApi();
const url = '/api/admin/texts';
const logoUrl = '/api/admin/logo';

export const loadTexts = (target) => api.load(url, target);
export const updateTextSection = (section, body) => api.put(`${url}/${section}`, body);
export const uploadLogo = (file) => api.post(logoUrl, imageForm(file));
export const deleteLogo = () => api.del(logoUrl);
export const updateFont = (role, family) => api.put(`${url}/fonts/${role}`, { family });
export const fetchFontFamilies = () => api.get('/api/admin/fonts');
