import { describe, expect, it, vi } from 'vitest';

const answers = [];
const sent = [];

vi.mock('../composables/useApi.js', () => ({
    useApi: () => ({
        put: (url, { ids }) => {
            sent.push(ids);
            return new Promise((resolve) => { answers.push(() => resolve(ids.map((id) => ({ id })))); });
        },
    }),
}));

const { useProducts } = await import('./useShop.js');
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('saving the order of the products', () => {
    it('sends saves one after the other and drops the answer of a superseded one', async () => {
        const { products, reorder } = useProducts();
        products.value = [{ id: 'b' }, { id: 'a' }];
        const first = reorder(['b', 'a']);
        products.value = [{ id: 'a' }, { id: 'b' }];
        const second = reorder(['a', 'b']);
        await settle();
        expect(sent).toEqual([['b', 'a']]);

        answers[0]();
        await first;
        await settle();
        expect(products.value.map((product) => product.id)).toEqual(['a', 'b']);
        expect(sent).toEqual([['b', 'a'], ['a', 'b']]);

        answers[1]();
        await second;
        expect(products.value.map((product) => product.id)).toEqual(['a', 'b']);
    });
});
