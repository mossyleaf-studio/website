<script setup>
import { inject } from 'vue';
import { useFollowOrder } from '../../../application/useFollowOrder.js';
import OrderStatus from '../components/orders/OrderStatus.vue';

const props = defineProps({
    data: { type: Object, required: true },
    cartUrl: { type: String, required: true },
});

const { order, stalled } = useFollowOrder(props.data.order, props.data.statusUrl, inject('placedOrder'));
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
