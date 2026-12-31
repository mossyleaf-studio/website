<script setup lang="ts">
import type { CartData } from '../../../domain/pageTypes.ts';
import type { QuoteIssue } from '../../../domain/salesTypes.ts';
import { CART, RESERVATION, provided } from '../injections.ts';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePricing } from '../../../application/usePricing.ts';
import { issueNotices } from '../../../i18n/cartNotices.ts';
import { focusAfterRetry } from '../../composables/focusAfterRetry.ts';
import Breadcrumb from '../components/products/Breadcrumb.vue';
import CartLine from '../components/orders/CartLine.vue';
import Notice from '../components/shared/Notice.vue';
import OrderSummary from '../components/orders/OrderSummary.vue';
import PillButton from '../components/shared/PillButton.vue';

const props = defineProps<{ data: CartData; home: string }>();

const DEBOUNCE = 300;

const { t, locale } = useI18n();
const cart = provided(CART);
const reservation = provided(RESERVATION);
const { country, request, quote, lines, pending, failure, price } = usePricing(cart, reservation, props.data);
const issues = ref<QuoteIssue[]>([]);
const refused = ref<QuoteIssue[]>([]);
const unreserved = ref<'tooMany' | 'other' | null>(null);
const heading = ref<HTMLElement | null>(null);
const retryButton = ref<{ $el: HTMLElement } | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
let priced: string | null = null;

const stored = computed(() => cart.cart.value);
const empty = computed(() => stored.value.lines.length === 0);
const units = computed(() => cart.units.value);

const notices = computed(() => issueNotices([...issues.value, ...refused.value], t, locale.value));
const shown = computed(() => failure.value ?? unreserved.value);

async function ask() {
    clearTimeout(timer);
    failure.value = null;
    pending.value = !empty.value;
    const reserved = await reservation.sync();
    if (reserved.failure) unreserved.value = reserved.failure;
    else if (reserved.issues?.length) refused.value = reserved.issues;
    if (empty.value) {
        pending.value = false;
        issues.value = [];
        return;
    }
    await price((answer) => {
        issues.value = answer.issues;
        priced = request.value;
    });
}

watch(request, (current) => {
    clearTimeout(timer);
    pending.value = current !== priced;
    if (pending.value) timer = setTimeout(() => void ask(), DEBOUNCE);
    else failure.value = null;
});

onMounted(async () => {
    await reservation.settled();
    void ask();
});
onBeforeUnmount(() => clearTimeout(timer));

function changed() {
    refused.value = [];
    unreserved.value = null;
}

function changeQuantity(sku: string, quantity: number) {
    changed();
    cart.setQuantity(sku, quantity);
}

async function retry() {
    unreserved.value = null;
    await ask();
    await focusAfterRetry(retryButton, heading);
}

async function remove(sku: string) {
    changed();
    cart.remove(sku);
    void reservation.sync();
    await nextTick();
    heading.value?.focus();
}
</script>

<template>
    <article class="cart" data-test="cart">
        <div class="cart__top">
            <Breadcrumb :items="[{ label: t('nav.home'), url: home }, { label: data.title }]" />
            <header class="cart__header">
                <h1 ref="heading" class="cart__title" tabindex="-1">{{ data.title }}</h1>
                <p v-if="!empty" class="cart__units" data-test="cart-units">{{ $t('cart.units', { count: units }, units) }}</p>
            </header>
        </div>

        <Notice v-if="data.sandboxMissing" class="cart__sandbox" tone="error" data-test="cart-sandbox-missing">
            <p>{{ $t('cart.sandboxMissing') }}</p>
        </Notice>

        <div class="cart__notice" role="status">
            <Notice v-if="notices.length" tone="error" :title="$t('cart.issues.title')" data-test="cart-issues">
                <p v-for="text in notices" :key="text">{{ text }}</p>
            </Notice>
        </div>

        <Notice v-if="shown" class="cart__notice" tone="error" role="alert" data-test="cart-failure">
            <p>{{ $t(`cart.failure.${shown}`) }}</p>
            <PillButton ref="retryButton" class="cart__retry" tone="paper" data-test="cart-retry" @click="retry">{{ $t('cart.failure.retry') }}</PillButton>
        </Notice>

        <div v-if="empty" class="cart__empty" data-test="cart-empty">
            <p>{{ $t('cart.empty') }}</p>
            <PillButton :href="data.shopUrl" data-shop>{{ $t('cart.seeShop') }}</PillButton>
        </div>

        <div v-else-if="quote" class="cart__body">
            <ul class="cart__lines" :aria-label="$t('cart.lines')">
                <CartLine v-for="(line, index) in lines" :id="`cart-quantity-${index}`" :key="line.sku" :line="line" @quantity="changeQuantity(line.sku, $event)" @remove="remove(line.sku)" />
            </ul>
            <OrderSummary v-model:country="country" class="cart__summary" :quote="quote" :countries="data.countries" :checkout-url="data.checkoutUrl" :busy="pending || shown !== null" />
            <p class="cart__more"><a :href="data.shopUrl" data-shop>{{ $t('cart.backToShop') }}</a></p>
        </div>

        <div v-else-if="!shown" class="cart__loading" aria-busy="true" data-test="cart-loading">
            <span class="visually-hidden">{{ $t('cart.loading') }}</span>
            <span v-for="row in Math.min(stored.lines.length, 3)" :key="row" class="cart__placeholder" aria-hidden="true" />
        </div>
    </article>
</template>

<style scoped>
.cart {
    display: grid;
    gap: var(--space-6);
}

.cart__top {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
}

.cart__header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2) var(--space-4);
}

.cart__title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: var(--font-size-title);
    line-height: 1.08;
}

.cart__title:focus {
    outline: none;
}

.cart__title:focus-visible {
    outline: 0.1875rem solid var(--color-ink);
}

.cart__units {
    font-family: var(--font-ui);
    font-size: var(--font-size-sm);
    color: var(--color-muted);
}

.cart__notice,
.cart__sandbox {
    max-width: 44rem;
}

.cart__sandbox p {
    overflow-wrap: anywhere;
}

.cart__notice:empty {
    margin-top: calc(-1 * var(--space-6));
}

.cart__retry {
    justify-self: start;
    margin-top: var(--space-2);
}

.cart__empty {
    display: grid;
    justify-items: start;
    gap: var(--space-5);
}

.cart__body {
    display: grid;
    gap: var(--space-6);
    align-items: start;
}

.cart__lines {
    container-type: inline-size;
    border-top: 0.0625rem solid var(--color-edge);
}

.cart__more {
    font-size: var(--font-size-sm);
}

.cart__summary {
    justify-self: end;
    width: min(100%, 28rem);
}

.cart__summary :deep(.order-summary__row--total dd) {
    font-size: var(--font-size-xl);
}

.cart__loading {
    container-type: inline-size;
    display: grid;
    border-top: 0.0625rem solid var(--color-edge);
}

.cart__placeholder {
    height: 9rem;
    border-bottom: 0.0625rem solid var(--color-edge);
    background: linear-gradient(var(--color-wash-leaf), var(--color-wash-leaf)) 0 var(--space-4) / 5rem 5rem no-repeat;
    opacity: 0.6;
}

@container (min-width: 44rem) {
    .cart__placeholder {
        height: 8.0625rem;
        background-size: 6rem 6rem;
    }
}
</style>
