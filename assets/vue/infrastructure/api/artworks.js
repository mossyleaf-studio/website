import { imageForm } from '../imageForm.js';
import { orderRequests } from '../orderRequests.js';
import { useApi } from '../useApi.js';

const api = useApi();
const url = '/api/admin/artworks';

export const loadArtworks = (target) => api.load(url, target);
export const uploadArtwork = (file) => api.post(url, imageForm(file));
export const updateArtwork = (id, body) => api.put(`${url}/${id}`, body);
export const featureArtwork = (id) => api.put(`${url}/${id}/featured`);
export const unfeatureArtwork = (id) => api.del(`${url}/${id}/featured`);
export const deleteArtwork = (id) => api.del(`${url}/${id}`);
export const artworkOrder = orderRequests(url);
