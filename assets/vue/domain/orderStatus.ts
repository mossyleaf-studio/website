import type { OrderStatus } from './salesTypes.ts';

export const POLL_INTERVAL = 4000;
export const POLL_WINDOW = 10 * 60 * 1000;

export const keepAsking = (status: string, startedAt: number, now: number) => status === 'pending' && now - startedAt < POLL_WINDOW;

export function statusView(order: Pick<OrderStatus, 'status' | 'paymentUrl'>, { stalled = false } = {}) {
    const pending = order.status === 'pending';
    const state = pending && stalled ? 'stalled' : order.status;

    return {
        state,
        progress: state === 'pending',
        payUrl: pending || order.status === 'failed' ? order.paymentUrl : null,
        backToCart: ['failed', 'expired'].includes(order.status),
        reload: pending,
        settled: ['paid', 'shipped'].includes(order.status),
    };
}

export const trackingOf = (order: Pick<OrderStatus, 'status' | 'trackingNumber'>) => (order.status === 'shipped' ? order.trackingNumber || null : null);
