import { shallowReactive } from 'vue';
import { deleteProductPhoto, orderProductPhotos, refreshProducts, uploadProductPhoto } from '../infrastructure/api/products.js';
import { products, replaceProduct } from './useProducts.js';

const photoOrders = shallowReactive(new Map());
const photoWrites = new Map();

function inTurn(id, write) {
    const turn = (photoWrites.get(id) ?? Promise.resolve()).catch(() => {}).then(write);
    photoWrites.set(id, turn);
    return turn;
}

function sortPhotos(photos, ids = []) {
    const rank = (photo) => (ids.includes(photo.id) ? ids.indexOf(photo.id) : ids.length);
    return [...photos].sort((a, b) => rank(a) - rank(b));
}

function savePhotoOrder(id, ids) {
    photoOrders.set(id, ids);
    return inTurn(id, async () => {
        try {
            const current = products.value.find((product) => product.id === id).photos;
            return replaceProduct(await orderProductPhotos(id, sortPhotos(current, ids).map((photo) => photo.id)));
        } catch (error) {
            refreshProducts().catch(() => {});
            throw error;
        } finally {
            if (photoOrders.get(id) === ids) photoOrders.delete(id);
        }
    });
}

export function useProductPhotos() {
    return {
        uploadPhoto: (id, file) => inTurn(id, async () => replaceProduct(await uploadProductPhoto(id, file))),
        deletePhoto: (id, photo) => inTurn(id, async () => {
            await deleteProductPhoto(id, photo);
            products.value = products.value.map((product) => (product.id === id ? { ...product, photos: product.photos.filter((candidate) => candidate.id !== photo) } : product));
        }),
        reorderPhotos: savePhotoOrder,
        shownPhotos: (product) => sortPhotos(product.photos, photoOrders.get(product.id)),
    };
}
