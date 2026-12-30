import { onScopeDispose, ref, watch } from 'vue';
import { requestOrderStatus } from '../infrastructure/api/checkout.js';
import { POLL_INTERVAL, keepAsking, statusView } from '../domain/orderStatus.js';

export function useFollowOrder(known, statusUrl, placedOrder) {
    const order = ref(known);
    const stalled = ref(false);
    const startedAt = Date.now();
    let timer = null;
    let active = true;

    async function ask() {
        const answer = await requestOrderStatus(statusUrl).catch(() => order.value);
        if (!active) return;
        order.value = answer;
        schedule();
    }

    function schedule() {
        if (keepAsking(order.value.status, startedAt, Date.now())) timer = setTimeout(ask, POLL_INTERVAL);
        else stalled.value = order.value.status === 'pending';
    }

    watch(
        () => statusView(order.value).settled,
        (settled) => settled && placedOrder.paid(order.value.reference),
        { immediate: true },
    );

    schedule();
    onScopeDispose(() => {
        active = false;
        clearTimeout(timer);
    });

    return { order, stalled };
}
