import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useOrders } from './useOrders.js';

const PAID = { id: 'o1', status: 'paid' };
const OTHER = { id: 'o2', status: 'pending' };

async function loadedOrders(answer) {
    vi.stubGlobal('fetch', (url, { method }) => Promise.resolve(method === 'GET' ? new Response(JSON.stringify([PAID, OTHER])) : answer(url)));
    const scope = effectScope();
    const api = scope.run(useOrders);
    await scope.run(api.load);
    await new Promise((resolve) => setTimeout(resolve));
    return api;
}

const accepted = (data) => () => new Response(JSON.stringify({ data, refreshed: {} }), { status: 200, headers: { 'X-Refreshed': '1' } });

afterEach(() => vi.unstubAllGlobals());

describe('the actions on an order', () => {
    it.each([
        ['ship', 'shipped'],
        ['cancel', 'cancelled'],
        ['checkPayment', 'paid'],
    ])('%s takes the state of the answer', async (action, status) => {
        const { orders, [action]: run } = await loadedOrders(accepted({ id: 'o2', status }));

        await run('o2');

        expect(orders.value).toEqual([PAID, { id: 'o2', status }]);
    });

    it('removes a deleted order', async () => {
        const { orders, remove } = await loadedOrders(accepted(null));

        await remove('o2');

        expect(orders.value).toEqual([PAID]);
    });

    it.each([
        ['ship', 422],
        ['cancel', 422],
        ['checkPayment', 503],
        ['remove', 422],
    ])('a refused %s leaves the orders as they were', async (action, status) => {
        const { orders, [action]: run } = await loadedOrders(() => new Response('{}', { status }));

        await expect(run('o1')).rejects.toMatchObject({ status });

        expect(orders.value).toEqual([PAID, OTHER]);
    });
});
