<script setup>
import { ChevronDown } from '@lucide/vue';
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePlaceOrder } from '../../../application/usePlaceOrder.js';
import { usePricing } from '../../../application/usePricing.js';
import { issueNotices } from '../../../i18n/cartNotices.js';
import { orderPayload } from '../../../domain/checkoutValidation.js';
import { formatPrice } from '../../../i18n/money.js';
import { focusAfterRetry } from '../../composables/focusAfterRetry.js';
import CheckoutForm from '../components/orders/CheckoutForm.vue';
import Notice from '../components/shared/Notice.vue';
import OrderSummary from '../components/orders/OrderSummary.vue';
import PillButton from '../components/shared/PillButton.vue';
import SummaryLines from '../components/orders/SummaryLines.vue';

const props = defineProps({
    data: { type: Object, required: true },
});

const { t, locale } = useI18n();
const cart = inject('cart');
const reservation = inject('reservation');
const placedOrder = inject('placedOrder');

let active = true;
const leaveForTheCart = () => {
    if (!active) return;
    reservation.carry();
    window.Turbo ? window.Turbo.visit(props.data.cartUrl, { action: 'replace' }) : window.location.replace(props.data.cartUrl);
};

const { country, request, quote, lines, pending, failure: quoteFailure, price } = usePricing(cart, reservation, props.data, { emptied: leaveForTheCart });
const { sending, place: send, reopen } = usePlaceOrder(placedOrder, props.data.ordersUrl);
const failure = ref(null);
const outdated = ref(null);
const open = ref(false);
const form = ref(null);
const notice = ref(null);
const heading = ref(null);
const retryButton = ref(null);
let asking = null;
let priced = null;
const placedUrl = ref(null);
const returned = ref(false);
const waitingUrl = ref(null);

const zone = computed(() => quote.value?.shipping?.zone ?? null);
const payable = computed(() => quote.value !== null && quote.value.deliverable && !pending.value && quoteFailure.value === null);
const basis = computed(() => {
    const { lines, country } = JSON.parse(request.value);

    return JSON.stringify({ lines, country });
});
const total = computed(() => (quote.value ? formatPrice(quote.value.total, locale.value) : ''));

async function priceLatest() {
    pending.value = true;
    await reservation.settled();
    if (!active) return null;
    quoteFailure.value = null;
    if (cart.cart.value.lines.length === 0) return leaveForTheCart();

    const sent = request.value;
    priced = basis.value;
    const answer = await price(() => {
        priced = basis.value;
    });

    return !answer && sent !== request.value ? priceLatest() : answer;
}

function ask() {
    asking ??= priceLatest().finally(() => {
        asking = null;
    });

    return asking;
}

async function retry() {
    await ask();
    await focusAfterRetry(retryButton, heading);
}

function showIssues(answer) {
    if (answer?.issues.length) outdated.value = issueNotices(answer.issues, t, locale.value);
}

watch(basis, async (current) => {
    if (current === priced) return;
    const retrying = document.activeElement === retryButton.value?.$el;
    outdated.value = null;
    showIssues(await ask());
    if (retrying) await focusAfterRetry(retryButton, heading);
});

function restored(event) {
    if (!event.persisted) return;
    reopen();
    returned.value = placedUrl.value !== null;
    ask();
}

onBeforeUnmount(() => {
    active = false;
    window.removeEventListener('pageshow', restored);
});

onMounted(async () => {
    window.addEventListener('pageshow', restored);
    showIssues(await ask());
});

async function showNotice() {
    await nextTick();
    notice.value?.$el.focus();
}

async function refresh() {
    const answer = await ask();
    if (!answer) return;
    outdated.value = [t('checkout.failure.outdated', { amount: formatPrice(answer.total, locale.value) }), ...issueNotices(answer.issues, t, locale.value)];
    await showNotice();
}

async function place(delivery) {
    if (!payable.value || sending.value) return;
    failure.value = null;
    outdated.value = null;
    returned.value = false;
    waitingUrl.value = null;
    const result = await send(orderPayload(delivery, { lines: cart.cart.value.lines, country: country.value, expectedTotal: quote.value.total, zone: zone.value, cart: reservation.id.value }));
    if (result.outcome === 'placed') {
        placedUrl.value = result.statusUrl;
        return window.location.assign(result.paymentUrl);
    }
    if (result.outcome === 'fields') return form.value.showErrors(result.fields);
    if (result.outcome === 'empty') return leaveForTheCart();
    if (result.outcome === 'outdated') return refresh();
    if (result.outcome === 'waiting') waitingUrl.value = result.statusUrl;
    failure.value = result.outcome;
    await showNotice();
}
</script>

<template>
    <article class="checkout" data-test="checkout">
        <header class="checkout__header">
            <h1 ref="heading" class="checkout__title" tabindex="-1">{{ data.title }}</h1>
            <a class="checkout__back" :href="data.cartUrl" data-cart-back>{{ $t('checkout.backToCart') }}</a>
        </header>

        <Notice v-if="data.testCard" class="checkout__test-card" tone="success" data-test="checkout-test-card">
            <p>{{ $t('checkout.testCard') }}</p>
        </Notice>

        <Notice v-if="quoteFailure" class="checkout__quote-failure" tone="error" role="alert" data-test="checkout-quote-failure">
            <p>{{ $t(`cart.failure.${quoteFailure}`) }}</p>
            <PillButton class="checkout__retry" ref="retryButton" tone="paper" @click="retry">{{ $t('cart.failure.retry') }}</PillButton>
        </Notice>

        <div class="checkout__body">
            <aside class="checkout__aside">
                <button class="checkout__toggle" type="button" aria-controls="checkout-summary" :aria-expanded="open ? 'true' : 'false'" data-test="checkout-summary-toggle" @click="open = !open">
                    <span>{{ open ? $t('checkout.hideSummary') : $t('checkout.showSummary') }}</span>
                    <ChevronDown :class="['checkout__chevron', { 'checkout__chevron--open': open }]" aria-hidden="true" />
                    <strong class="checkout__toggle-total">{{ total }}</strong>
                </button>
                <div id="checkout-summary" :class="['checkout__summary', { 'checkout__summary--open': open }]">
                    <OrderSummary v-if="quote" :quote="quote" :countries="data.countries" :choose-country="false" :busy="pending || quoteFailure !== null">
                        <SummaryLines :lines="lines" :label="$t('cart.lines')" />
                    </OrderSummary>
                    <div v-else-if="!quoteFailure" class="checkout__placeholder" aria-busy="true" data-test="checkout-loading">
                        <span class="visually-hidden">{{ $t('checkout.loading') }}</span>
                    </div>
                </div>
            </aside>

            <CheckoutForm ref="form" v-model:country="country" class="checkout__form" :countries="data.countries" :addresses-url="data.addressesUrl" :terms-url="data.termsUrl" :zone="zone" :total="quote ? quote.total : null" :busy="!payable" :sending="sending" @submit="place">
                <template #notice>
                    <Notice v-if="returned" tone="success" :title="$t('checkout.placed.title')" data-test="checkout-placed">
                        <p>{{ $t('checkout.placed.text') }}</p>
                        <p><a :href="placedUrl" data-turbo="false">{{ $t('checkout.placed.link') }}</a></p>
                    </Notice>
                    <Notice v-if="outdated" ref="notice" tone="error" :title="$t('cart.issues.title')" tabindex="-1" role="alert" data-test="checkout-outdated">
                        <p v-for="text in outdated" :key="text">{{ text }}</p>
                    </Notice>
                    <Notice v-else-if="failure" ref="notice" tone="error" tabindex="-1" role="alert" data-test="checkout-failure">
                        <p>{{ $t(`checkout.failure.${failure}`) }}</p>
                        <p v-if="failure === 'waiting' && waitingUrl"><a :href="waitingUrl" data-turbo="false" data-test="checkout-waiting-link">{{ $t('checkout.placed.link') }}</a></p>
                    </Notice>
                </template>
            </CheckoutForm>
        </div>
    </article>
</template>

<style scoped>
.checkout {
    display: grid;
    gap: var(--space-6);
}

.checkout__header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2) var(--space-5);
}

.checkout__title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(2.125rem, 1.5rem + 2.5vw, var(--font-size-3xl));
    line-height: 1.08;
}

.checkout__title:focus {
    outline: none;
}

.checkout__title:focus-visible {
    outline: 0.1875rem solid var(--color-ink);
}

.checkout__back {
    display: inline-flex;
    align-items: center;
    min-height: var(--tap);
    font-family: var(--font-ui);
    font-size: var(--font-size-sm);
}

.checkout__quote-failure,
.checkout__test-card {
    max-width: 44rem;
}

.checkout__retry {
    justify-self: start;
    margin-top: var(--space-2);
}

.checkout__body {
    display: grid;
    gap: var(--space-6);
    align-items: start;
}

.checkout__aside {
    display: grid;
    gap: var(--space-3);
}

.checkout__toggle {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    min-height: var(--tap);
    padding: var(--space-2) var(--space-4);
    font: inherit;
    font-family: var(--font-ui);
    font-size: var(--font-size-sm);
    color: var(--color-ink);
    text-align: start;
    background: var(--color-card);
    border: var(--border-strong);
    border-radius: var(--radius-photo);
    cursor: pointer;
}

.checkout__toggle:focus-visible {
    outline: 0.1875rem solid var(--color-ink);
    outline-offset: 0.125rem;
}

.checkout__chevron {
    width: 1.25rem;
    height: 1.25rem;
    transition: rotate var(--transition);
}

.checkout__chevron--open {
    rotate: 180deg;
}

.checkout__toggle-total {
    margin-inline-start: auto;
    font-size: var(--font-size-lg);
    font-variant-numeric: tabular-nums;
}

.checkout__summary:not(.checkout__summary--open) {
    display: none;
}

.checkout__summary {
    padding-top: var(--space-4);
}

.checkout__placeholder {
    min-height: 16rem;
    background: var(--color-card);
    border: 0.0625rem solid var(--color-edge);
    border-radius: var(--radius-sm);
    opacity: 0.6;
}

.checkout__form {
    max-width: 36rem;
}

@media (min-width: 56rem) {
    .checkout__body {
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
        column-gap: var(--space-8);
    }

    .checkout__aside {
        grid-column: 2;
        grid-row: 1;
        position: sticky;
        top: var(--space-6);
    }

    .checkout__form {
        grid-column: 1;
        grid-row: 1;
    }

    .checkout__toggle {
        display: none;
    }

    .checkout__summary:not(.checkout__summary--open) {
        display: block;
    }

    .checkout__summary {
        padding-top: var(--space-3);
    }
}

@media (prefers-reduced-motion: reduce) {
    .checkout__chevron {
        transition: none;
    }
}
</style>
