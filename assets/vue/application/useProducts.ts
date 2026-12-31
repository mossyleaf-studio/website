import { ref } from 'vue';
import { describeProduct, hideProduct, loadProducts, pickProduct, productOrder, showProduct, unpickProduct } from '../infrastructure/api/products.ts';
import { orderQueue } from './orderQueue.ts';
import type { Product } from '../domain/catalogueTypes.ts';

export const products = ref<Product[]>([]);

const saveProductOrder = orderQueue(productOrder, products);

export function replaceProduct(saved: Product) {
    products.value = products.value.map((product) => (product.id === saved.id ? saved : product));
    return saved;
}

export function useProducts() {
    return {
        products,
        load: () => loadProducts(products),
        describe: async (id: string, body: unknown) => replaceProduct(await describeProduct(id, body)),
        show: async (id: string) => replaceProduct(await showProduct(id)),
        hide: async (id: string) => replaceProduct(await hideProduct(id)),
        pick: async (id: string) => replaceProduct(await pickProduct(id)),
        unpick: async (id: string) => replaceProduct(await unpickProduct(id)),
        reorder: saveProductOrder,
    };
}
