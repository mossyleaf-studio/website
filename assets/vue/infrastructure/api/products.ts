import type { Ref } from 'vue';
import type { Product } from '../../domain/catalogueTypes.ts';
import { isProduct, isProducts } from '../adminGuards.ts';
import { imageForm } from '../imageForm.ts';
import { orderRequests } from '../orderRequests.ts';
import { checked } from '../payloadGuards.ts';
import { guard } from '../responseCache.ts';
import { useApi } from '../useApi.ts';

export const PRODUCTS = '/api/admin/products';

const api = useApi();
guard(PRODUCTS, isProducts);

const product = checked(isProduct);
const put = async (path: string, body?: unknown) => product(await api.put(`${PRODUCTS}/${path}`, body));
const del = async (path: string) => product(await api.del(`${PRODUCTS}/${path}`));

export const productOrder = orderRequests(PRODUCTS, checked(isProducts));

export const loadProducts = (target: Ref<Product[]>) => api.load(PRODUCTS, target);
export const refreshProducts = () => api.refresh(PRODUCTS);
export const describeProduct = (id: string, body: unknown) => put(id, body);
export const showProduct = (id: string) => put(`${id}/visibility`);
export const hideProduct = (id: string) => del(`${id}/visibility`);
export const pickProduct = (id: string) => put(`${id}/pick`);
export const unpickProduct = (id: string) => del(`${id}/pick`);
export const uploadProductPhoto = async (id: string, file: Blob) => product(await api.post(`${PRODUCTS}/${id}/photos`, imageForm(file)));
export const deleteProductPhoto = (id: string, photo: string) => api.del(`${PRODUCTS}/${id}/photos/${photo}`);
export const orderProductPhotos = (id: string, ids: string[]) => put(`${id}/photos/order`, { ids });
