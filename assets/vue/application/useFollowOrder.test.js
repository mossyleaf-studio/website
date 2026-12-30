import { effectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POLL_INTERVAL, POLL_WINDOW } from '../domain/orderStatus.js';
import { useFollowOrder } from './useFollowOrder.js';

const order = (status) => ({ status, reference: 'R1' });
const answer = (status) => ({ ok: true, status: 200, json: async () => order(status) });
let fetch;
let paid;

beforeEach(() => {
    vi.useFakeTimers();
    fetch = vi.fn(async () => answer('pending'));
    paid = vi.fn();
    vi.stubGlobal('fetch', fetch);
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const follow = (status = 'pending') => {
    const scope = effectScope();

    return { scope, ...scope.run(() => useFollowOrder(order(status), '/status', { paid })) };
};
const wait = (times = 1) => vi.advanceTimersByTimeAsync(POLL_INTERVAL * times);

describe('following an order', () => {
    it('asks 4 s after the start and after each answer, one request at a time, until the order is settled', async () => {
        let reply;
        fetch.mockImplementationOnce(() => new Promise((resolve) => (reply = resolve)));
        const { order: known } = follow();

        await vi.advanceTimersByTimeAsync(POLL_INTERVAL - 1);
        expect(fetch).not.toHaveBeenCalled();
        await wait(3);
        expect(fetch).toHaveBeenCalledTimes(1);

        reply(answer('pending'));
        fetch.mockImplementation(async () => answer('paid'));
        await wait();
        expect(known.value.status).toBe('paid');
        expect(paid).toHaveBeenCalledExactlyOnceWith('R1');
        await wait(3);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('keeps the last known order when a request fails, and asks again', async () => {
        fetch.mockImplementation(async () => Promise.reject(new TypeError('offline')));
        const { order: known } = follow();

        await wait(2);
        expect(known.value).toEqual(order('pending'));
        expect(fetch).toHaveBeenCalledTimes(2);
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
        let reply;
        fetch.mockImplementation(() => new Promise((resolve) => (reply = resolve)));
        const { scope, order: known } = follow();
        await wait();

        scope.stop();
        reply(answer('paid'));
        await wait(3);
        expect(known.value.status).toBe('pending');
        expect(paid).not.toHaveBeenCalled();
        expect(fetch).toHaveBeenCalledTimes(1);
    });
});
