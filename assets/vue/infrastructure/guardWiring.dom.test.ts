import { afterEach, expect, test, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import type { ShippingZone } from '../domain/salesTypes.ts';
import { cancelOrder, checkOrderPayment, shipOrder } from './api/orders.ts';
import { describeProduct, productOrder, showProduct } from './api/products.ts';
import { loadShippingZones, saveShippingZone } from './api/shippingZones.ts';
import { useApi } from './useApi.ts';

const URL = '/api/admin/shipping-zones';
const ZONE = { code: 'france', price: 450, freeFrom: null, enabled: true };
const BAD = [{ ...ZONE, price: '450' }];

afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
});

const answering = (body: unknown) => {
    const fetch = vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { headers: { 'X-Refreshed': '1' } })));
    vi.stubGlobal('fetch', fetch);
    return fetch;
};

test('a guarded list is never shown nor kept when it is refused', async () => {
    document.body.innerHTML = `<script type="application/json" id="app-preload">${JSON.stringify({ [URL]: BAD })}</script>`;
    const shown = ref<ShippingZone[]>([]);
    const scope = effectScope(true);
    const asked = answering(BAD);

    await expect(scope.run(() => loadShippingZones(shown))).rejects.toThrow();
    expect(asked).toHaveBeenCalledOnce();
    expect(shown.value).toEqual([]);

    answering([ZONE]);
    await useApi().refresh(URL);
    expect(shown.value).toEqual([ZONE]);

    answering(BAD);
    await expect(useApi().refresh(URL)).rejects.toThrow();
    expect(shown.value).toEqual([ZONE]);

    answering({ data: BAD[0], refreshed: { [URL]: BAD } });
    await expect(saveShippingZone('france', {})).rejects.toThrow();
    expect(shown.value).toEqual([ZONE]);
    scope.stop();
});

test.each([
    ['a shipment', () => shipOrder('1', 'x')],
    ['a cancellation', () => cancelOrder('1')],
    ['a payment check', () => checkOrderPayment('1')],
    ['a product', () => describeProduct('1', {})],
    ['a product shown', () => showProduct('1')],
    ['a product order', () => productOrder.save(['1'])],
])('the answer of %s is checked', async (_name, save) => {
    answering({ data: {}, refreshed: {} });

    await expect(save()).rejects.toThrow();
});
