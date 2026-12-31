import { describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useProducts } from './useProducts.ts';
import { toCents } from '../domain/cents.ts';

const ORDER = '/api/admin/products/order';
const settle = () => new Promise((resolve) => setTimeout(resolve));
const product = (id: string) => ({
    id, reference: id, name: id, displayName: id, slug: id, title: id, titleFr: '', description: '', descriptionFr: '', facts: '', factsFr: '',
    retired: false, visible: false, picked: false, price: toCents(500), category: { id: 'c', name: 'c', label: '', labelFr: '' }, variants: [], photos: [], collection: null, position: 0, onSale: false, preview: null,
});
const listOf = (ids: string[]) => ids.map(product);
const reply = (data: unknown, refreshed: Record<string, unknown>) => new Response(JSON.stringify({ data, refreshed }), { status: 200, headers: { 'X-Refreshed': '1' } });

describe('saving the order of the products', () => {
    it('sends saves one after the other and never shows the order of a superseded one', async () => {
        const sent: unknown[] = [];
        const answers: ((list: string[]) => void)[] = [];
        vi.stubGlobal('fetch', (url: string, { method, body }: { method: string; body?: string }) => {
            if (method === 'GET') return Promise.resolve(new Response(JSON.stringify(listOf(['a', 'b', 'c']))));
            const ids = body ? (JSON.parse(body) as { ids: unknown }).ids : null;
            if (url === ORDER) sent.push(ids);
            return new Promise((resolve) => { answers.push((list) => resolve(reply(url === ORDER ? listOf(list) : product('c'), { '/api/admin/products': listOf(list) }))); });
        });
        const scope = effectScope();
        const { products, load, reorder, show } = scope.run(useProducts) ?? expect.fail('No scope.');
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
        answers[1]?.(['b', 'a', 'c']);
        await visibility;
        answers[0]?.(['b', 'a', 'c']);
        await first;
        await settle();
        expect(shown()).toBe('bca');

        answers[2]?.(['b', 'c', 'a']);
        await second;
        expect(shown()).toBe('bca');
        await scope.run(load);
        expect(shown()).toBe('bca');
        scope.stop();
        vi.unstubAllGlobals();
    });
});
