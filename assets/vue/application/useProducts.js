import { ref } from 'vue';
import { PRODUCTS, describeProduct, hideProduct, loadProducts, pickProduct, showProduct, unpickProduct } from '../infrastructure/api/products.js';
import { useApi } from '../infrastructure/useApi.js';
import { orderQueue } from './orderQueue.js';

export const products = ref([]);

const saveProductOrder = orderQueue(useApi(), PRODUCTS, products);

export function replaceProduct(saved) {
    products.value = products.value.map((product) => (product.id === saved.id ? saved : product));
    return saved;
}

export function useProducts() {
    return {
        products,
        load: () => loadProducts(products),
        describe: async (id, body) => replaceProduct(await describeProduct(id, body)),
        show: async (id) => replaceProduct(await showProduct(id)),
        hide: async (id) => replaceProduct(await hideProduct(id)),
        pick: async (id) => replaceProduct(await pickProduct(id)),
        unpick: async (id) => replaceProduct(await unpickProduct(id)),
        reorder: saveProductOrder,
    };
}
