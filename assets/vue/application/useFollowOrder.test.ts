import { effectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { POLL_INTERVAL, POLL_WINDOW } from '../domain/orderStatus.ts';
import { useFollowOrder } from './useFollowOrder.ts';
import type { OrderStatus } from '../domain/salesTypes.ts';
import { toCents } from '../domain/cents.ts';

const order = (status: string): OrderStatus => ({ status, reference: 'R1', test: false, paymentUrl: null, lines: [], goods: toCents(500), shipping: toCents(0), total: toCents(500), placedAt: '2026-11-20T10:00:00+00:00', trackingNumber: null });
const answer = (status: string) => ({ ok: true, status: 200, json: () => Promise.resolve(order(status)) });
let fetch: Mock<() => Promise<unknown>>;
let paid: Mock<(reference: string) => void>;

beforeEach(() => {
    vi.useFakeTimers();
    fetch = vi.fn<() => Promise<unknown>>(() => Promise.resolve(answer('pending')));
    paid = vi.fn<(reference: string) => void>();
    vi.stubGlobal('fetch', fetch);
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const follow = (status = 'pending') => {
    const scope = effectScope();
    const followed = scope.run(() => useFollowOrder(order(status), '/status', { paid })) ?? expect.fail('No scope.');

    return { scope, ...followed };
};
const wait = (times = 1) => vi.advanceTimersByTimeAsync(POLL_INTERVAL * times);

describe('following an order', () => {
    it('asks 4 s after the start and after each answer, one request at a time, until the order is settled', async () => {
        let reply: ((value: unknown) => void) | undefined;
        fetch.mockImplementationOnce(() => new Promise((resolve) => { reply = resolve; }));
        const { order: known } = follow();

        await vi.advanceTimersByTimeAsync(POLL_INTERVAL - 1);
        expect(fetch).not.toHaveBeenCalled();
        await wait(3);
        expect(fetch).toHaveBeenCalledTimes(1);

        reply?.(answer('pending'));
        fetch.mockImplementation(() => Promise.resolve(answer('paid')));
        await wait();
        expect(known.value.status).toBe('paid');
        expect(paid).toHaveBeenCalledExactlyOnceWith('R1');
        await wait(3);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('keeps the last known order when a request fails, and asks again', async () => {
        fetch.mockImplementation(() => Promise.reject(new TypeError('offline')));
        const { order: known } = follow();

        await wait(2);
        expect(known.value).toEqual(order('pending'));
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it.each([
        ['not JSON', () => Promise.reject(new SyntaxError('Unexpected token'))],
        ['empty', () => Promise.resolve(null)],
        ['unreadable', () => Promise.resolve({ status: 'paid' })],
    ])('keeps the last known order when a 200 answer is %s, and shows the next good one', async (_name, json) => {
        fetch.mockImplementationOnce(() => Promise.resolve({ ok: true, status: 200, json }));
        const { order: known } = follow();

        await wait();
        expect(known.value).toEqual(order('pending'));
        fetch.mockImplementation(() => Promise.resolve(answer('paid')));
        await wait();
        expect(known.value.status).toBe('paid');
    });

    it.each(['paid', 'shipped', 'failed', 'expired'])('asks nothing about an order already %s', async (status) => {
        follow(status);

        await wait(3);
        expect(fetch).not.toHaveBeenCalled();
        expect(paid).toHaveBeenCalledTimes(['paid', 'shipped'].includes(status) ? 1 : 0);
    });

    it('stops and says stalled when still pending after 10 minutes', async () => {
        const { stalled } = follow();

        await vi.advanceTimersByTimeAsync(POLL_WINDOW - 1);
        expect(stalled.value).toBe(false);
        await wait();
        expect(stalled.value).toBe(true);
        const asked = fetch.mock.calls.length;
        await wait(3);
        expect(fetch).toHaveBeenCalledTimes(asked);
    });

    it('asks no more when left while the timer waits', async () => {
        follow().scope.stop();

        await wait(3);
        expect(fetch).not.toHaveBeenCalled();
    });

    it('ignores the late answer when left while a request is in flight', async () => {
        let reply: ((value: unknown) => void) | undefined;
        fetch.mockImplementation(() => new Promise((resolve) => { reply = resolve; }));
        const { scope, order: known } = follow();
        await wait();

        scope.stop();
        reply?.(answer('paid'));
        await wait(3);
        expect(known.value.status).toBe('pending');
        expect(paid).not.toHaveBeenCalled();
        expect(fetch).toHaveBeenCalledTimes(1);
    });
});
