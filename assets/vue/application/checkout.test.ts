import { effectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CART_KEY, PLACED_KEY, PLACED_URL_KEY, RESERVATION_KEY } from '../domain/cart.ts';
import { useAddressLookup } from './useAddressLookup.ts';
import { useCart } from './useCart.ts';
import { usePlaceOrder } from './usePlaceOrder.ts';
import { usePlacedOrder } from './usePlacedOrder.ts';
import { usePricing } from './usePricing.ts';
import { useReservation } from './useReservation.ts';

const ID = 'a'.repeat(32);
const LINE = { sku: 'A', quantity: 2 };
const COUNTRIES = [{ code: 'FR' }, { code: 'BE' }];
let store: Map<string, string>;
let calls: [string, unknown][];
let answering: (url: string) => Answer | Promise<Answer>;

type Answer = { status: number; body: unknown };

const QUOTED = { title: 'Moss', url: '/a', variant: null, image: null, unitPrice: 500, quantity: 1, lineTotal: 500, available: 5 };
const quoted = (lines: object[]) => ({ status: 200, body: { lines: lines.map((line) => ({ ...QUOTED, ...line })), issues: [], expiresIn: 3600, goods: 500, shipping: null, deliverable: true, total: 500, units: 1 } });
const refusing = (status: number, extra = {}) => () => ({ status, body: { title: 'no', ...extra } });

beforeEach(() => {
    store = new Map([
        [CART_KEY, JSON.stringify({ lines: [LINE], country: 'FR' })],
        [RESERVATION_KEY, JSON.stringify({ id: ID, until: Date.now() + 100000 })],
    ]);
    calls = [];
    answering = () => quoted([LINE]);
    vi.stubGlobal('window', {
        localStorage: {
            getItem: (key: string) => (store.has(key) ? store.get(key) : null),
            setItem: (key: string, value: string) => store.set(key, value),
            removeItem: (key: string) => store.delete(key),
        },
        addEventListener: () => {},
        removeEventListener: () => {},
    });
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init: { body: string }) => {
            calls.push([url, JSON.parse(init.body)]);
            const answer = await answering(url);

            return { ok: answer.status < 400, status: answer.status, json: () => Promise.resolve(answer.body) };
        }),
    );
});

afterEach(() => vi.unstubAllGlobals());

const mount = (options?: { emptied: () => void }) =>
    effectScope(true).run(() => {
        const cart = useCart();
        const reservation = useReservation(cart);
        const placedOrder = usePlacedOrder(cart, reservation);
        void reservation.load('/reservation');
        const pricing = usePricing(cart, reservation, { quoteUrl: '/quote', countries: COUNTRIES, defaultCountry: 'FR' }, options);

        return { cart, reservation, placedOrder, pricing, order: usePlaceOrder(placedOrder, '/orders') };
    }) ?? expect.fail('No scope.');

describe('pricing', () => {
    it('keeps the cart over a quote with a text total, and takes a good one on retry', async () => {
        const { cart, pricing } = mount();
        answering = () => ({ status: 200, body: { ...quoted([LINE]).body, total: '500' } });

        expect(await pricing.price()).toBeNull();
        expect(pricing.failure.value).toBe('other');
        expect(pricing.quote.value).toBeNull();
        expect(cart.cart.value.lines).toEqual([LINE]);

        answering = () => quoted([LINE]);
        expect(await pricing.price()).not.toBeNull();
    });

    it.each([
        ['a success', () => quoted([])],
        ['a failure', refusing(500)],
    ])('drops a late answer, %s included', async (name, answer) => {
        const { cart, pricing } = mount();
        answering = () => {
            cart.setCountry('BE');
            return answer();
        };
        const before = store.get(CART_KEY)?.replace('FR', 'BE');

        expect(await pricing.price()).toBeNull();
        expect(pricing.quote.value).toBeNull();
        expect(pricing.failure.value).toBeNull();
        expect(store.get(CART_KEY)).toBe(before);
    });

    it.each([
        [429, 'tooMany'],
        [500, 'other'],
    ])('reads a %i as %s', async (status, failure) => {
        const { pricing } = mount();
        answering = refusing(status);
        await pricing.price();

        expect(pricing.failure.value).toBe(failure);
    });

    it('stores a lowered line and reserves it before the adopted callback returns', async () => {
        const { pricing } = mount();
        const low = { sku: 'A', quantity: 1, unitPrice: 500 };
        answering = () => quoted([low]);
        let request: string | undefined;

        await pricing.price(() => { request = pricing.request.value; });

        expect((JSON.parse(store.get(CART_KEY) ?? '') as { lines: unknown }).lines).toEqual([{ sku: 'A', quantity: 1 }]);
        expect(pricing.request.value).toBe(request);
        expect(pricing.lines.value[0]?.lineTotal).toBe(500);
        await vi.waitFor(() => expect(calls.map(([url]) => url)).toEqual(['/quote', '/reservation']));
    });

    it('leaves for the cart on a quote without a line, keeping the stored cart', async () => {
        const emptied = vi.fn();
        const { pricing } = mount({ emptied });
        answering = () => quoted([]);

        await pricing.price();

        expect(emptied).toHaveBeenCalledOnce();
        expect((JSON.parse(store.get(CART_KEY) ?? '') as { lines: unknown }).lines).toEqual([LINE]);
    });
});

describe('placing an order', () => {
    const accepted = () => ({ status: 201, body: { reference: 'ML-1', statusUrl: '/order/1', paymentUrl: '/pay' } });

    it('sends once, and stores the order before the payment page is left for', async () => {
        const { order } = mount();
        answering = accepted;

        const [first, second] = await Promise.all([order.place({}), order.place({})]);

        expect(first).toEqual({ outcome: 'placed', statusUrl: '/order/1', paymentUrl: '/pay' });
        expect(second).toBeNull();
        expect(await order.place({})).toBeNull();
        expect(calls).toHaveLength(1);
        expect(store.get(PLACED_KEY)).toBe('ML-1');
        expect(store.get(PLACED_URL_KEY)).toBe('/order/1');
    });

    it.each([
        ['an outdated price', refusing(409), { outcome: 'outdated' }],
        ['a 422 without a field', refusing(422), { outcome: 'outdated' }],
        ['an empty cart', refusing(422, { code: 'sales.empty_cart' }), { outcome: 'empty' }],
        ['a refused field', refusing(422, { violations: [{ propertyPath: 'email', title: 'bad' }] }), { outcome: 'fields', fields: { email: { text: 'bad' } } }],
        ['a 429', refusing(429), { outcome: 'tooMany' }],
        ['a server error', refusing(500), { outcome: 'payment' }],
    ])('reads %s and allows paying again', async (name, answer, outcome) => {
        const { order } = mount();
        answering = answer;

        expect(await order.place({})).toEqual(outcome);
        expect(order.sending.value).toBe(false);
        expect(calls).toHaveLength(1);
    });

    it.each([
        ['with', '/order/1', '/order/1'],
        ['without', null, null],
    ])('keeps the link to an order awaiting payment, %s a stored address', async (name, stored, statusUrl) => {
        if (stored) store.set(PLACED_URL_KEY, stored);
        const { order } = mount();
        answering = refusing(409, { code: 'sales.order_awaiting_payment' });

        expect(await order.place({})).toEqual({ outcome: 'waiting', statusUrl });
        expect(mount().placedOrder.placedUrl()).toBe(statusUrl);
    });
});

describe('the address lookup', () => {
    const form = { line1: '1 rue des Lilas', postalCode: '75001', city: 'Paris' };

    it('asks in France only and hides a failure', async () => {
        const lookup = useAddressLookup('/addresses');
        answering = refusing(500);
        expect(await lookup.suggest(form, 'BE')).toEqual([]);
        expect(calls).toEqual([]);
        expect(await lookup.suggest(form, 'FR')).toEqual([]);
        await lookup.verify(form, 'FR');
        expect(lookup.advice.value).toBeNull();
    });

    it('drops an advice that arrives after the address changed', async () => {
        const lookup = useAddressLookup('/addresses');
        answering = () => {
            lookup.forget();
            return { status: 200, body: { suggestions: [] } };
        };
        await lookup.verify(form, 'FR');
        expect(lookup.advice.value).toBeNull();
    });
});
