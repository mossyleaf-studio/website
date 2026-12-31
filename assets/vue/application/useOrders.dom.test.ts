import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useOrders } from './useOrders.ts';

const order = (id: string, status: string) => ({
    id, status, reference: 'ML-1', placedAt: '2026-11-20T10:00:00+00:00', name: 'Ada', email: 'ada@example.com', line1: '1 rue', postalCode: '75001', city: 'Paris', country: 'FR', statusUrl: '/o',
    test: false, hasCheckout: true, goods: 500, shipping: 0, total: 500, units: 1, lines: [],
});
const PAID = order('o1', 'paid');
const OTHER = order('o2', 'pending');

async function loadedOrders(answer: (url: string) => Response) {
    vi.stubGlobal('fetch', (url: string, { method }: RequestInit) => Promise.resolve(method === 'GET' ? new Response(JSON.stringify([PAID, OTHER])) : answer(url)));
    const scope = effectScope();
    const api = scope.run(useOrders) ?? expect.fail('No scope.');
    await scope.run(api.load);
    await new Promise((resolve) => setTimeout(resolve));
    return api;
}

const accepted = (data: unknown) => () => new Response(JSON.stringify({ data, refreshed: {} }), { status: 200, headers: { 'X-Refreshed': '1' } });

afterEach(() => vi.unstubAllGlobals());

describe('the actions on an order', () => {
    it.each([
        ['ship', 'shipped'],
        ['cancel', 'cancelled'],
        ['checkPayment', 'paid'],
    ])('%s takes the state of the answer', async (action, status) => {
        const api = await loadedOrders(accepted(order('o2', status)));
        const { orders } = api;

        await (action === 'ship' ? api.ship('o2', 'LA1') : action === 'cancel' ? api.cancel('o2') : api.checkPayment('o2'));

        expect(orders.value).toEqual([PAID, order('o2', status)]);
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
        const api = await loadedOrders(() => new Response('{}', { status }));
        const { orders } = api;
        const run = { ship: () => api.ship('o1', 'LA1'), cancel: () => api.cancel('o1'), checkPayment: () => api.checkPayment('o1'), remove: () => api.remove('o1') }[action];

        await expect(run?.()).rejects.toMatchObject({ status });

        expect(orders.value).toEqual([PAID, OTHER]);
    });
});
