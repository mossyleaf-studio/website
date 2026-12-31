<script setup lang="ts">
import type { OrderData } from '../../../domain/pageTypes.ts';
import { PLACED_ORDER, provided } from '../injections.ts';
import { useFollowOrder } from '../../../application/useFollowOrder.ts';
import OrderStatus from '../components/orders/OrderStatus.vue';

const props = defineProps<{ data: OrderData; cartUrl: string }>();

const { order, stalled } = useFollowOrder(props.data.order, props.data.statusUrl, provided(PLACED_ORDER));
const pageUrl = window.location.pathname;
</script>

<template>
    <article class="order" data-test="order">
        <h1 class="order__title">{{ data.title }}</h1>
        <OrderStatus class="order__sheet" :order="order" :stalled="stalled" :cart-url="cartUrl" :page-url="pageUrl" />
    </article>
</template>

<style scoped>
.order {
    display: grid;
    gap: var(--space-7);
    width: 100%;
    max-width: 44rem;
    margin-inline: auto;
}

.order__title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(2.125rem, 1.5rem + 2.5vw, var(--font-size-3xl));
    line-height: 1.08;
}
</style>
