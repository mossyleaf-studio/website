import { orderRequests } from '../orderRequests.js';
import { useApi } from '../useApi.js';

export const PRODUCTS = '/api/admin/products';

const api = useApi();

export const productOrder = orderRequests(PRODUCTS);

export const loadProducts = (target) => api.load(PRODUCTS, target);
export const refreshProducts = () => api.refresh(PRODUCTS);
export const describeProduct = (id, body) => api.put(`${PRODUCTS}/${id}`, body);
export const showProduct = (id) => api.put(`${PRODUCTS}/${id}/visibility`);
export const hideProduct = (id) => api.del(`${PRODUCTS}/${id}/visibility`);
export const pickProduct = (id) => api.put(`${PRODUCTS}/${id}/pick`);
export const unpickProduct = (id) => api.del(`${PRODUCTS}/${id}/pick`);
export const uploadProductPhoto = (id, file) => {
    const body = new FormData();
    body.append('image', file);
    return api.post(`${PRODUCTS}/${id}/photos`, body);
};
export const deleteProductPhoto = (id, photo) => api.del(`${PRODUCTS}/${id}/photos/${photo}`);
export const orderProductPhotos = (id, ids) => api.put(`${PRODUCTS}/${id}/photos/order`, { ids });
