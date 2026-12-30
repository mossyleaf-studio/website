import { describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useProducts } from './useProducts.js';

const ORDER = '/api/admin/products/order';
const settle = () => new Promise((resolve) => setTimeout(resolve));
const listOf = (ids) => ids.map((id) => ({ id }));
const reply = (data, refreshed) => new Response(JSON.stringify({ data, refreshed }), { status: 200, headers: { 'X-Refreshed': '1' } });

describe('saving the order of the products', () => {
    it('sends saves one after the other and never shows the order of a superseded one', async () => {
        const sent = [];
        const answers = [];
        vi.stubGlobal('fetch', (url, { method, body }) => {
            if (method === 'GET') return Promise.resolve(new Response(JSON.stringify(listOf(['a', 'b', 'c']))));
            const ids = body ? JSON.parse(body).ids : null;
            if (url === ORDER) sent.push(ids);
            return new Promise((resolve) => { answers.push((list) => resolve(reply(listOf(list), { '/api/admin/products': listOf(list) }))); });
        });
        const scope = effectScope();
        const { products, load, reorder, show } = scope.run(useProducts);
        const shown = () => products.value.map((product) => product.id).join('');
        await scope.run(load);

        products.value = listOf(['b', 'a', 'c']);
        const first = reorder(['b', 'a', 'c']);
        products.value = listOf(['b', 'c', 'a']);
        const second = reorder(['b', 'c', 'a']);
        await settle();
        expect(sent).toEqual([['b', 'a', 'c']]);

        const visibility = show('c');
        await settle();
        answers[1](['b', 'a', 'c']);
        await visibility;
        answers[0](['b', 'a', 'c']);
        await first;
        await settle();
        expect(shown()).toBe('bca');

        answers[2](['b', 'c', 'a']);
        await second;
        expect(shown()).toBe('bca');
        await scope.run(load);
        expect(shown()).toBe('bca');
        scope.stop();
        vi.unstubAllGlobals();
    });
});
