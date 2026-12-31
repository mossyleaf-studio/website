import { describe, expect, it } from 'vitest';
import { isOrderStatus, isQuote } from './shopGuards.ts';

const line = { sku: 'A', title: 'Moss', variant: null, unitPrice: 500, quantity: 2, lineTotal: 1000, image: null, url: '/a', available: 3 };
const quote = { lines: [line], issues: [], goods: 1000, shipping: { zone: 'france', price: 450, freeFrom: null, free: false }, deliverable: true, total: 1450, units: 2 };
const order = { reference: 'ML-1', status: 'on-hold', test: false, paymentUrl: null, lines: [line], goods: 1000, shipping: 450, total: 1450, placedAt: '2026-11-20T10:00:00+00:00', trackingNumber: null };

describe('isQuote', () => {
    it('accepts what the server sends, whatever else it adds', () => {
        expect(isQuote({ ...quote, extra: true })).toBe(true);
        expect(isQuote({ ...quote, shipping: null })).toBe(true);
    });

    it('accepts a quote without the keys no page reads', () => {
        expect(isQuote({ ...quote, units: undefined, issues: [{ type: 'gone', title: null }] })).toBe(true);
        expect(isOrderStatus({ ...order, placedAt: undefined })).toBe(true);
    });

    it.each([
        ['a total in text', { ...quote, total: '1450' }],
        ['a price with decimals', { ...quote, lines: [{ ...line, unitPrice: 4.5 }] }],
        ['no line', { ...quote, lines: undefined }],
        ['no answer', null],
    ])('refuses %s', (_name, answer) => {
        expect(isQuote(answer)).toBe(false);
    });
});

describe('isOrderStatus', () => {
    it('accepts an order, of a status it does not know', () => {
        expect(isOrderStatus(order)).toBe(true);
    });

    it('refuses an order without its total', () => {
        expect(isOrderStatus({ ...order, total: undefined })).toBe(false);
    });
});
