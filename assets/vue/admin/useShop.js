import { ref, shallowReactive } from 'vue';
import { useApi } from '../infrastructure/useApi.js';
import { orderQueue } from './orderQueue.js';

const PRODUCTS = '/api/admin/products';
const CATEGORIES = '/api/admin/categories';
const COLLECTIONS = '/api/admin/collections';
const CONVENTIONS = '/api/admin/conventions';
const LEGAL_PAGES = '/api/admin/legal-pages';
const SHIPPING_ZONES = '/api/admin/shipping-zones';

const api = useApi();

const products = ref([]);
const categories = ref([]);

const saveProductOrder = orderQueue(api, PRODUCTS, products);

function replaceProduct(saved) {
    products.value = products.value.map((product) => (product.id === saved.id ? saved : product));
    return saved;
}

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
            return replaceProduct(await api.put(`${PRODUCTS}/${id}/photos/order`, { ids: sortPhotos(current, ids).map((photo) => photo.id) }));
        } catch (error) {
            api.refresh(PRODUCTS).catch(() => {});
            throw error;
        } finally {
            if (photoOrders.get(id) === ids) photoOrders.delete(id);
        }
    });
}

export function useProducts() {
    return {
        products,
        load: () => api.load(PRODUCTS, products),
        describe: async (id, body) => replaceProduct(await api.put(`${PRODUCTS}/${id}`, body)),
        show: async (id) => replaceProduct(await api.put(`${PRODUCTS}/${id}/visibility`)),
        hide: async (id) => replaceProduct(await api.del(`${PRODUCTS}/${id}/visibility`)),
        pick: async (id) => replaceProduct(await api.put(`${PRODUCTS}/${id}/pick`)),
        unpick: async (id) => replaceProduct(await api.del(`${PRODUCTS}/${id}/pick`)),
        reorder: saveProductOrder,
        uploadPhoto: (id, file) => inTurn(id, async () => {
            const body = new FormData();
            body.append('image', file);
            return replaceProduct(await api.post(`${PRODUCTS}/${id}/photos`, body));
        }),
        deletePhoto: (id, photo) => inTurn(id, async () => {
            await api.del(`${PRODUCTS}/${id}/photos/${photo}`);
            products.value = products.value.map((product) => (product.id === id ? { ...product, photos: product.photos.filter((candidate) => candidate.id !== photo) } : product));
        }),
        reorderPhotos: savePhotoOrder,
        shownPhotos: (product) => sortPhotos(product.photos, photoOrders.get(product.id)),
    };
}

export function useCategories() {
    return {
        categories,
        load: () => api.load(CATEGORIES, categories),
        label: async (id, body) => {
            const saved = await api.put(`${CATEGORIES}/${id}`, body);
            categories.value = categories.value.map((category) => (category.id === saved.id ? saved : category));
            return saved;
        },
        reorder: async (ids) => {
            categories.value = await api.put(`${CATEGORIES}/order`, { ids });
        },
    };
}

const collections = ref([]);

export function useCollections() {
    const replace = (saved) => {
        collections.value = collections.value.map((collection) => (collection.id === saved.id ? saved : collection));
        return saved;
    };
    return {
        collections,
        load: () => api.load(COLLECTIONS, collections),
        label: async (id, body) => replace(await api.put(`${COLLECTIONS}/${id}`, body)),
        show: async (id) => replace(await api.put(`${COLLECTIONS}/${id}/visibility`)),
        hide: async (id) => replace(await api.del(`${COLLECTIONS}/${id}/visibility`)),
        reorder: async (ids) => {
            collections.value = await api.put(`${COLLECTIONS}/order`, { ids });
        },
    };
}

const conventions = ref([]);

export function useConventions() {
    const replace = (saved) => {
        conventions.value = conventions.value.map((convention) => (convention.id === saved.id ? saved : convention));
        return saved;
    };
    return {
        conventions,
        load: () => api.load(CONVENTIONS, conventions),
        create: (body) => api.post(CONVENTIONS, body),
        edit: (id, body) => api.put(`${CONVENTIONS}/${id}`, body),
        remove: (id) => api.del(`${CONVENTIONS}/${id}`),
        show: async (id) => replace(await api.put(`${CONVENTIONS}/${id}/visibility`)),
        hide: async (id) => replace(await api.del(`${CONVENTIONS}/${id}/visibility`)),
    };
}

const legalPages = ref([]);

export function useLegalPages() {
    return {
        legalPages,
        load: () => api.load(LEGAL_PAGES, legalPages),
        save: async (kind, body) => {
            const saved = await api.put(`${LEGAL_PAGES}/${kind}`, body);
            legalPages.value = legalPages.value.map((page) => (page.kind === kind ? saved : page));
            return saved;
        },
    };
}

const shippingZones = ref([]);

export function useShippingZones() {
    return {
        shippingZones,
        load: () => api.load(SHIPPING_ZONES, shippingZones),
        save: async (code, body) => {
            const saved = await api.put(`${SHIPPING_ZONES}/${code}`, body);
            shippingZones.value = shippingZones.value.map((zone) => (zone.code === code ? saved : zone));
            return saved;
        },
    };
}
