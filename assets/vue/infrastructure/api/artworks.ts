import type { Ref } from 'vue';
import type { Artwork } from '../../domain/contentTypes.ts';
import { imageForm } from '../imageForm.ts';
import { orderRequests } from '../orderRequests.ts';
import { useApi } from '../useApi.ts';

const api = useApi();
const url = '/api/admin/artworks';

export const loadArtworks = (target: Ref<Artwork[]>) => api.load(url, target);
export const uploadArtwork = (file: Blob) => api.post<Artwork>(url, imageForm(file));
export const updateArtwork = (id: string, body: unknown) => api.put<Artwork>(`${url}/${id}`, body);
export const featureArtwork = (id: string) => api.put<Artwork[]>(`${url}/${id}/featured`);
export const unfeatureArtwork = (id: string) => api.del<Artwork>(`${url}/${id}/featured`);
export const deleteArtwork = (id: string) => api.del(`${url}/${id}`);
export const artworkOrder = orderRequests<Artwork>(url);
