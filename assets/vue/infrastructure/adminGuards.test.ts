import { describe, expect, it } from 'vitest';
import { isOrder, isOrders, isProduct, isShippingZone } from './adminGuards.ts';

const order = {
    id: 'o1', reference: 'ML-1', status: 'paid', placedAt: '2026-11-20T10:00:00+00:00', name: 'Ada', email: 'ada@example.com', line1: '1 rue', postalCode: '75001', city: 'Paris', country: 'FR', statusUrl: '/o',
    test: false, hasCheckout: true, goods: 500, shipping: 0, total: 500, units: 1, trackingNumber: null, lines: [{ sku: 'A', title: 'Moss', variant: null, quantity: 1, unitPrice: 500, lineTotal: 500 }],
};
const product = {
    id: 'p1', reference: 'R', name: 'Fox', displayName: 'Fox', slug: 'fox', title: 'Fox', titleFr: '', description: '', descriptionFr: '', facts: '', factsFr: '', retired: false, visible: true, picked: true,
    price: 500, category: { id: 'c' }, collection: null, variants: [{ sku: 'A', name: null, stock: 1 }], photos: [],
};
const zone = { code: 'france', price: 450, freeFrom: null, enabled: true };

describe('the admin guards', () => {
    it('accept what the server sends', () => {
        expect([isOrder(order), isProduct(product), isShippingZone(zone)]).toEqual([true, true, true]);
    });

    it('accept a list row with only what the list shows, and no text amount', () => {
        const { lines, goods, shipping, ...row } = order;
        expect([isOrders([row]), isOrders([{ ...row, total: '500' }]), isOrder(row)]).toEqual([true, false, false]);
    });

    it('refuse an amount that is missing, in text or with decimals', () => {
        expect([isOrder({ ...order, total: '500' }), isProduct({ ...product, price: 4.5 }), isShippingZone({ ...zone, freeFrom: undefined })]).toEqual([false, false, false]);
        expect(isOrder({ ...order, lines: undefined })).toBe(false);
    });
});
