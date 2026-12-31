import { afterEach, expect, test, vi } from 'vitest';
import { effectScope } from 'vue';
import { CART_KEY } from '../domain/cart.ts';
import { useCart } from './useCart.ts';
import { usePricing } from './usePricing.ts';
import { useReservation } from './useReservation.ts';

const LINE = { sku: 'A', quantity: 2 };
const QUOTED = { ...LINE, title: 'Moss', url: '/a', variant: null, image: null, unitPrice: 500, lineTotal: 1000, available: 5 };
const QUOTE = { lines: [QUOTED], issues: [], goods: 1000, shipping: null, deliverable: true, total: 1000 };

afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
});

test('a quote with a text total keeps the cart, and a good retry is taken', async () => {
    window.localStorage.setItem(CART_KEY, JSON.stringify({ lines: [LINE], country: 'FR' }));
    let body: unknown = { ...QUOTE, total: '1000' };
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify(body)))));
    const scope = effectScope(true);
    const { cart, pricing } = scope.run(() => {
        const cart = useCart();
        return { cart, pricing: usePricing(cart, useReservation(cart), { quoteUrl: '/quote', countries: [{ code: 'FR' }], defaultCountry: 'FR' }) };
    }) ?? expect.fail('No scope.');

    expect(await pricing.price()).toBeNull();
    expect(pricing.failure.value).toBe('other');
    expect(pricing.quote.value).toBeNull();
    expect(cart.cart.value.lines).toEqual([LINE]);

    body = QUOTE;
    expect(await pricing.price()).not.toBeNull();
    expect(pricing.quote.value?.total).toBe(1000);
    scope.stop();
});
