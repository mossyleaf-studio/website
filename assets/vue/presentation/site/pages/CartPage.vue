<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ApiError } from '../../../domain/apiError.js';
import { postJson } from '../../../infrastructure/http.js';
import { pricedLines } from '../../../domain/cart.js';
import { issueNotices } from '../../../i18n/cartNotices.js';
import { chosenCountry } from '../../../domain/shipping.js';
import CartLine from '../components/orders/CartLine.vue';
import Notice from '../components/shared/Notice.vue';
import OrderSummary from '../components/orders/OrderSummary.vue';
import PillButton from '../components/shared/PillButton.vue';

const props = defineProps({
    data: { type: Object, required: true },
});

const DEBOUNCE = 300;

const { t, locale } = useI18n();
const cart = inject('cart');
const quote = ref(null);
const issues = ref([]);
const failure = ref(null);
const refused = ref([]);
const unreserved = ref(null);
const pending = ref(false);
const heading = ref(null);
let timer = null;
let priced = null;

const stored = computed(() => cart.cart.value);
const country = computed({
    get: () => chosenCountry(stored.value.country, props.data.countries, props.data.defaultCountry),
    set: (code) => cart.setCountry(code),
});
const request = computed(() => JSON.stringify({ lines: stored.value.lines.map(({ sku, quantity }) => ({ sku, quantity })), country: country.value, cart: cart.id.value ?? undefined }));
const empty = computed(() => stored.value.lines.length === 0);
const lines = computed(() => (quote.value ? pricedLines(stored.value, quote.value) : []));
const units = computed(() => cart.units.value);

const notices = computed(() => issueNotices([...issues.value, ...refused.value], t, locale.value));
const shown = computed(() => failure.value ?? unreserved.value);

async function ask() {
    clearTimeout(timer);
    failure.value = null;
    pending.value = !empty.value;
    const reserved = await cart.sync();
    if (reserved.failure) unreserved.value = reserved.failure;
    else if (reserved.issues.length) refused.value = reserved.issues;
    const sent = request.value;
    if (empty.value) {
        pending.value = false;
        issues.value = [];
        return;
    }

    try {
        const answer = await postJson(props.data.quoteUrl, JSON.parse(sent));
        if (sent !== request.value) return;
        quote.value = answer;
        issues.value = answer.issues;
        cart.settle(answer);
        priced = request.value;
    } catch (error) {
        if (sent !== request.value) return;
        failure.value = error instanceof ApiError && error.status === 429 ? 'tooMany' : 'other';
    }
    pending.value = false;
}

watch(request, (current) => {
    clearTimeout(timer);
    pending.value = current !== priced;
    if (pending.value) timer = setTimeout(ask, DEBOUNCE);
    else failure.value = null;
});

onMounted(async () => {
    await cart.settled();
    ask();
});
onBeforeUnmount(() => clearTimeout(timer));

function changed() {
    refused.value = [];
    unreserved.value = null;
}

function changeQuantity(sku, quantity) {
    changed();
    cart.setQuantity(sku, quantity);
}

function retry() {
    unreserved.value = null;
    ask();
}

async function remove(sku) {
    changed();
    cart.remove(sku);
    cart.sync();
    await nextTick();
    heading.value?.focus();
}
</script>

<template>
    <article class="cart" data-test="cart">
        <header class="cart__header">
            <h1 ref="heading" class="cart__title" tabindex="-1">{{ data.title }}</h1>
            <p v-if="!empty" class="cart__units" data-test="cart-units">{{ $t('cart.units', { count: units }, units) }}</p>
        </header>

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
            <PillButton class="cart__retry" tone="paper" data-test="cart-retry" @click="retry">{{ $t('cart.failure.retry') }}</PillButton>
        </Notice>

        <div v-if="empty" class="cart__empty" data-test="cart-empty">
            <p class="cart__empty-text">{{ $t('cart.empty') }}</p>
            <PillButton :href="data.shopUrl" data-shop>{{ $t('cart.backToShop') }}</PillButton>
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

.cart__header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2) var(--space-4);
}

.cart__title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(2.125rem, 1.5rem + 2.5vw, var(--font-size-3xl));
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
    padding-block: var(--space-6);
    border-top: 0.0625rem solid var(--color-edge);
}

.cart__empty-text {
    max-width: 36ch;
    font-size: var(--font-size-lg);
    line-height: 1.4;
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

.cart__loading {
    display: grid;
    border-top: 0.0625rem solid var(--color-edge);
}

.cart__placeholder {
    height: 8rem;
    border-bottom: 0.0625rem solid var(--color-edge);
    background: linear-gradient(var(--color-wash-leaf), var(--color-wash-leaf)) 0 50% / 5rem 5rem no-repeat;
    opacity: 0.6;
}

@media (min-width: 56rem) {
    .cart__body {
        grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
        column-gap: var(--space-8);
    }

    .cart__summary {
        grid-row: span 2;
        position: sticky;
        top: var(--space-6);
    }

    .cart__more {
        grid-column: 1;
    }
}
</style>
