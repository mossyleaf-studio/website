import { ref } from 'vue';
import { describeProduct, hideProduct, loadProducts, pickProduct, productOrder, showProduct, unpickProduct } from '../infrastructure/api/products.js';
import { orderQueue } from './orderQueue.js';

export const products = ref([]);

const saveProductOrder = orderQueue(productOrder, products);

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
