import { effectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CART_KEY, RESERVATION_KEY } from '../domain/cart.js';
import { useCart } from './useCart.js';
import { usePlacedOrder } from './usePlacedOrder.js';
import { useReservation } from './useReservation.js';

const URL = '/api/shop/en/reservation';
const ID = 'a'.repeat(32);
let store;
let calls;
let answering;

const grantAll = ({ lines }) => ({ status: 200, body: { lines, issues: [], expiresIn: 3600 } });

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-20T10:00:00Z'));
    store = new Map();
    calls = [];
    answering = grantAll;
    vi.stubGlobal('window', {
        localStorage: {
            getItem: (key) => (store.has(key) ? store.get(key) : null),
            setItem: (key, value) => store.set(key, String(value)),
            removeItem: (key) => store.delete(key),
        },
        addEventListener: () => {},
        removeEventListener: () => {},
    });
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url, init) => {
            const body = JSON.parse(init.body);
            calls.push(body);
            const answer = await answering(body);
            if (answer instanceof Error) throw answer;

            return { ok: answer.status < 400, status: answer.status, json: async () => answer.body };
        }),
    );
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const mount = () => {
    const cart = effectScope().run(() => {
        const lines = useCart();
        const reservation = useReservation(lines);

        return { ...lines, ...reservation, ...usePlacedOrder(lines, reservation) };
    });
    cart.load(URL);

    return cart;
};
const seed = (lines, reservation = { id: ID, until: Date.now() + 1000 }) => {
    store.set(CART_KEY, JSON.stringify({ lines, country: null }));
    if (reservation) store.set(RESERVATION_KEY, JSON.stringify(reservation));
};
const stored = () => JSON.parse(store.get(CART_KEY));
const reservation = () => JSON.parse(store.get(RESERVATION_KEY));
const line = (sku, quantity) => ({ sku, quantity });
const refusing = (status) => () => ({ status, body: { title: 'no' } });

describe('adding to the cart', () => {
    it('writes the granted lines only once the server has answered', async () => {
        const cart = mount();
        let release;
        answering = (body) => new Promise((resolve) => (release = () => resolve(grantAll(body))));

        const added = cart.add(line('A', 2));

        expect(cart.units.value).toBe(0);
        expect(store.has(CART_KEY)).toBe(false);

        await vi.waitFor(() => expect(release).toBeTypeOf('function'));
        release();

        expect(await added).toEqual({ status: 'added', count: 2 });
        expect(stored().lines).toEqual([line('A', 2)]);
        expect(cart.units.value).toBe(2);
        expect(calls).toEqual([{ cart: cart.id.value, lines: [line('A', 2)] }]);
        expect(reservation().until).toBe(Date.now() + 3600 * 1000);
    });

    it('says how much was added when the server grants part of it, or nothing', async () => {
        const cart = mount();
        answering = () => ({ status: 200, body: { lines: [line('A', 1)], issues: [{ type: 'reduced', sku: 'A', title: 'Moss' }], expiresIn: 3600 } });

        expect(await cart.add(line('A', 3))).toEqual({ status: 'partly', count: 1 });
        expect(stored().lines).toEqual([line('A', 1)]);

        answering = () => ({ status: 200, body: { lines: [line('A', 1)], issues: [{ type: 'removed', sku: 'B', title: 'Fern' }, { type: 'reduced', sku: 'A', title: 'Moss' }], expiresIn: 3600 } });

        expect(await cart.add(line('B', 1))).toEqual({ status: 'gone', count: 0 });
        expect(stored().lines).toEqual([line('A', 1)]);
        expect(cart.alert.value).toEqual([{ type: 'reduced', sku: 'A', title: 'Moss' }]);
    });

    it.each([
        ['a network failure', () => new TypeError('offline'), 'unreachable'],
        ['a 429', refusing(429), 'tooMany'],
        ['a server error', refusing(500), 'unreachable'],
    ])('leaves the cart and the storage untouched after %s', async (name, answer, status) => {
        seed([line('A', 1)]);
        const cart = mount();
        answering = answer;
        const before = store.get(CART_KEY);

        expect(await cart.add(line('B', 1))).toEqual({ status });
        expect(store.get(CART_KEY)).toBe(before);
        expect(cart.units.value).toBe(1);
    });

    it('sends nothing when the cart cannot hold more of the product', async () => {
        seed([line('A', 10)]);
        const cart = mount();

        expect(await cart.add(line('A', 1))).toEqual({ status: 'full' });
        expect(calls).toEqual([]);
    });
});

describe('changing the cart', () => {
    it.each([
        ['a quantity change', (cart) => cart.setQuantity('A', 5)],
        ['a removal', (cart) => cart.remove('B')],
    ])('marks the reservation as due at once after %s, not after a change of country', (name, edit) => {
        const until = Date.now() + 1000;
        seed([line('A', 2), line('B', 1)]);
        const cart = mount();

        cart.setCountry('FR');

        expect(reservation().until).toBe(until);

        edit(cart);

        expect(reservation().until).toBeNull();
    });

    it('goes back to the reserved quantity when a raise is refused', async () => {
        seed([line('A', 2)]);
        const cart = mount();
        cart.setQuantity('A', 5);
        expect(cart.cart.value.lines).toEqual([line('A', 5)]);
        answering = () => ({ status: 200, body: { lines: [line('A', 3)], issues: [{ type: 'reduced', sku: 'A', title: 'Moss' }], expiresIn: 100 } });

        const result = await cart.sync();

        expect(result.issues).toHaveLength(1);
        expect(stored().lines).toEqual([line('A', 3)]);
    });

    it('goes back to the reserved quantity when a raise cannot be sent', async () => {
        seed([line('A', 2)]);
        const cart = mount();
        cart.setQuantity('A', 5);
        answering = refusing(429);

        expect(await cart.sync()).toEqual({ failure: 'tooMany' });
        expect(stored().lines).toEqual([line('A', 2)]);
    });

    it('adds quick clicks up into one request', async () => {
        seed([line('A', 1)]);
        const cart = mount();

        cart.setQuantity('A', 2);
        const first = cart.sync();
        cart.setQuantity('A', 3);
        const second = cart.sync();
        await Promise.all([first, second]);

        expect(calls).toEqual([{ cart: ID, lines: [line('A', 3)] }]);
    });

    it('keeps a quantity changed while a request is on its way and reserves it next', async () => {
        seed([line('A', 1)]);
        const cart = mount();
        cart.setQuantity('A', 2);
        answering = (body) => {
            if (calls.length === 1) cart.setQuantity('A', 3);
            return grantAll(body);
        };

        await cart.sync();
        expect(stored().lines).toEqual([line('A', 3)]);
        await cart.sync();

        expect(stored().lines).toEqual([line('A', 3)]);
        expect(calls.map(({ lines }) => lines)).toEqual([[line('A', 2)], [line('A', 3)]]);
    });

    it('keeps a removal when its request fails and sends the cart again at the next load', async () => {
        seed([line('A', 1), line('B', 1)]);
        const cart = mount();
        cart.remove('B');
        answering = () => new TypeError('offline');

        expect(await cart.sync()).toEqual({ failure: 'other' });
        expect(stored().lines).toEqual([line('A', 1)]);
        expect(reservation().until).toBeNull();

        answering = grantAll;
        calls = [];
        await mount().settled();

        expect(calls).toEqual([{ cart: ID, lines: [line('A', 1)] }]);
    });

    it('releases the units a quote lowered', async () => {
        seed([line('A', 3)]);
        const cart = mount();

        expect(cart.settle({ lines: [line('A', 1)] })).toBe(true);
        await cart.settled();

        expect(calls).toEqual([{ cart: ID, lines: [line('A', 1)] }]);
    });

    it('sends two operations started together one after the other', async () => {
        const cart = mount();
        const events = [];
        answering = async (body) => {
            events.push(`start ${body.lines.length}`);
            await Promise.resolve();
            await Promise.resolve();
            events.push(`end ${body.lines.length}`);

            return grantAll(body);
        };

        await Promise.all([cart.add(line('A', 1)), cart.add(line('B', 1))]);

        expect(events).toEqual(['start 1', 'end 1', 'start 2', 'end 2']);
        expect(stored().lines).toEqual([line('A', 1), line('B', 1)]);
    });
});

describe('a page load', () => {
    it('sends nothing before the hour is over', async () => {
        seed([line('A', 1)], { id: ID, until: Date.now() + 1000 });

        await mount().settled();

        expect(calls).toEqual([]);
    });

    it('reserves the whole cart again once the hour is over, then sends nothing', async () => {
        seed([line('A', 1), line('B', 2)], { id: ID, until: Date.now() - 1 });

        await mount().settled();

        expect(calls).toEqual([{ cart: ID, lines: [line('A', 1), line('B', 2)] }]);
        expect(reservation().until).toBe(Date.now() + 3600 * 1000);

        await mount().settled();

        expect(calls).toHaveLength(1);
    });

    it('reserves a cart saved before the feature once', async () => {
        seed([line('A', 1)], null);

        const cart = mount();
        await cart.settled();

        expect(calls).toEqual([{ cart: cart.id.value, lines: [line('A', 1)] }]);
        expect(cart.id.value).toMatch(/^[0-9a-f]{32}$/);
    });

    it('sends nothing with an empty cart', async () => {
        seed([], { id: ID, until: Date.now() - 1 });

        await mount().settled();

        expect(calls).toEqual([]);
    });

    it('tells the customer what could not be reserved again and corrects the cart', async () => {
        seed([line('A', 2)], { id: ID, until: Date.now() - 1 });
        answering = () => ({ status: 200, body: { lines: [], issues: [{ type: 'removed', sku: 'A', title: 'Moss' }], expiresIn: null } });

        const cart = mount();
        await cart.settled();

        expect(cart.alert.value).toEqual([{ type: 'removed', sku: 'A', title: 'Moss' }]);
        expect(stored().lines).toEqual([]);

        cart.load(URL);

        expect(cart.alert.value).toEqual([]);
    });

    it('keeps the alert for the page it was carried to', async () => {
        seed([line('A', 2)], { id: ID, until: Date.now() - 1 });
        answering = () => ({ status: 200, body: { lines: [], issues: [{ type: 'removed', sku: 'A', title: 'Moss' }], expiresIn: null } });
        const cart = mount();
        await cart.settled();

        cart.carry();
        cart.load(URL);

        expect(cart.alert.value).toHaveLength(1);
    });

    it('shows nothing when the renewal fails, and tries again at the next load', async () => {
        seed([line('A', 1)], { id: ID, until: Date.now() - 1 });
        answering = () => new TypeError('offline');

        const cart = mount();
        await cart.settled();

        expect(cart.alert.value).toEqual([]);

        answering = grantAll;
        await mount().settled();

        expect(calls).toHaveLength(2);
    });
});

describe('the cart id', () => {
    it('is 32 hexadecimal characters, kept across loads and changed after a paid order', async () => {
        const cart = mount();
        await cart.add(line('A', 1));
        const id = cart.id.value;

        expect(id).toMatch(/^[0-9a-f]{32}$/);
        expect(mount().id.value).toBe(id);

        cart.placed('ML-AAAA-BBBB', '/en/order/token');
        expect(cart.paid('ML-AAAA-BBBB')).toBe(true);
        expect(cart.id.value).toBeNull();

        await cart.add(line('B', 1));

        expect(cart.id.value).toMatch(/^[0-9a-f]{32}$/);
        expect(cart.id.value).not.toBe(id);
    });

    it('is replaced when the stored value is damaged', async () => {
        seed([], null);
        store.set(RESERVATION_KEY, '{"id":"not an id","until":"soon"}');
        const cart = mount();

        expect(cart.id.value).toBeNull();

        await cart.add(line('A', 1));

        expect(cart.id.value).toMatch(/^[0-9a-f]{32}$/);
    });
});

describe('the stored cart', () => {
    it('holds nothing for a paid order, even when a renewal was on its way', async () => {
        seed([line('A', 1)], { id: ID, until: Date.now() - 1 });
        const cart = mount();
        cart.placed('ML-AAAA-BBBB', '/en/order/token');
        answering = (body) => {
            if (calls.length === 1) cart.paid('ML-AAAA-BBBB');
            return grantAll(body);
        };

        await cart.settled();
        await cart.settled();

        expect(calls).toEqual([{ cart: ID, lines: [line('A', 1)] }, { cart: ID, lines: [] }]);
        expect(stored().lines).toEqual([]);
        expect(cart.id.value).toBeNull();
    });

    it('keeps the cart in the storage', async () => {
        const cart = mount();

        await cart.add(line('A', 2));

        expect(stored().lines).toEqual([line('A', 2)]);
        expect(mount().units.value).toBe(2);
    });

    it('writes nothing when the cart does not change', async () => {
        const cart = mount();
        await cart.add(line('A', 1));

        expect(cart.setQuantity('A', 1)).toBe(false);
        expect(cart.remove('Z')).toBe(false);
    });

    it('empties the cart once when the order that was placed is paid, keeping the country', async () => {
        const cart = mount();
        await cart.add(line('A', 2));
        cart.setCountry('FR');
        cart.placed('ML-AAAA-BBBB', '/en/order/token');

        expect(cart.placedUrl()).toBe('/en/order/token');
        expect(cart.paid('ML-AAAA-BBBB')).toBe(true);
        expect(stored()).toEqual({ lines: [], country: 'FR' });
        expect(cart.placedUrl()).toBeNull();

        await cart.add(line('B', 1));

        expect(cart.paid('ML-AAAA-BBBB')).toBe(false);
        expect(stored().lines).toEqual([line('B', 1)]);
    });

    it('leaves the cart alone for an order that was not the one placed from this browser', async () => {
        const cart = mount();
        await cart.add(line('A', 1));

        expect(cart.paid('ML-AAAA-BBBB')).toBe(false);

        cart.placed('ML-AAAA-BBBB', '/en/order/token');

        expect(cart.paid('ML-CCCC-DDDD')).toBe(false);
        expect(stored().lines).toEqual([line('A', 1)]);
    });

    it('starts empty when the storage cannot be read', () => {
        window.localStorage.getItem = () => {
            throw new Error('blocked');
        };

        expect(mount().units.value).toBe(0);
    });
});
