<script setup lang="ts">
import type { ProductData, ShopVariant } from '../../../domain/pageTypes.ts';
import type { CartLine } from '../../../domain/salesTypes.ts';
import { RESERVATION, provided } from '../injections.ts';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Breadcrumb from '../components/products/Breadcrumb.vue';
import BuyBox from '../components/products/BuyBox.vue';
import Markdown from '../components/shared/Markdown.vue';
import Notice from '../components/shared/Notice.vue';
import ProductGallery from '../components/products/ProductGallery.vue';
import ProductGrid from '../components/products/ProductGrid.vue';
import TapeLabel from '../components/shared/TapeLabel.vue';
import { preselectedVariant } from '../../../domain/buying.ts';
import { formatPrice, priceLabel } from '../../../i18n/money.ts';

const props = defineProps<{ data: ProductData; home: string; cartUrl: string }>();

const reservation = provided(RESERVATION);
const added = ref<Awaited<ReturnType<typeof reservation.add>> | null>(null);
const busy = ref(false);
const add = async (line: CartLine) => {
    busy.value = true;
    added.value = await reservation.add(line);
    busy.value = false;
};

const { t, locale } = useI18n();
const trail = computed(() => [{ label: t('nav.home'), url: props.home }, { label: props.data.category.label, url: props.data.category.url }, { label: props.data.title }]);
const picked = ref<ShopVariant | null>(preselectedVariant(props.data.variants));
const price = computed(() => (picked.value ? formatPrice(picked.value.price, locale.value) : priceLabel(t, props.data.price, locale.value, props.data.priceVaries ?? false)));
</script>

<template>
    <article class="product">
        <Breadcrumb :items="trail" />
        <div class="product__body">
            <ProductGallery class="product__gallery" :photos="data.photos" />
            <div class="product__details">
                <p v-if="data.hidden" class="product__hidden" data-hidden>
                    <TapeLabel tone="leaf">{{ $t('product.hidden') }}</TapeLabel>
                    <span>{{ $t('product.hiddenNote') }}</span>
                </p>
                <div class="product__heading">
                    <h1 class="product__title">{{ data.title }}</h1>
                    <p v-if="data.collection" class="product__collection" data-product-collection>
                        <span class="product__collection-label">{{ $t('product.collection') }}</span>{{ ' ' }}
                        <a class="product__collection-link" :href="data.collection.url">{{ data.collection.label }}</a>
                        <template v-if="data.collection.hidden">{{ ' ' }}<span class="product__collection-hidden" data-label>{{ $t('product.hidden') }}</span></template>
                    </p>
                </div>
                <div class="product__price">
                    <p class="product__amount" aria-live="polite" data-price>{{ price }}</p>
                    <p v-if="data.priceNote" class="product__note" data-price-note>{{ data.priceNote }}</p>
                </div>
                <BuyBox :variants="data.variants" :busy="busy" @add="add" @pick="picked = $event" />
                <div class="product__added" role="status">
                    <Notice v-if="added" :tone="added.status === 'added' ? 'success' : 'error'" data-test="cart-added">
                        <p>
                            {{ $t(`product.${added.status}`, { count: added.count ?? 0 }, added.count ?? 0) }}
                            <a :href="cartUrl" data-test="see-cart">{{ $t('product.seeCart') }}</a>
                        </p>
                    </Notice>
                </div>
                <Markdown v-if="data.description.length" class="product__description" data-description :nodes="data.description" />
            </div>
        </div>
        <section v-if="data.related.length" class="product__related" aria-labelledby="related-title" data-related>
            <h2 id="related-title" class="product__related-title">{{ $t('product.related') }}</h2>
            <ProductGrid :products="data.related" />
        </section>
    </article>
</template>

<style scoped>
.product {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-5);
}

.product__body {
    display: grid;
    gap: var(--space-6);
    align-items: start;
}

.product__details {
    display: grid;
    gap: var(--space-5);
    justify-items: start;
}

.product__hidden {
    display: grid;
    justify-items: start;
    gap: var(--space-2);
    max-width: 32ch;
    font-size: var(--font-size-sm);
}

.product__title {
    overflow-wrap: anywhere;
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(2rem, 1.5rem + 2vw, var(--font-size-3xl));
    line-height: 1.08;
    text-wrap: balance;
}

.product__heading {
    display: grid;
    gap: var(--space-2);
}

.product__collection {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-2);
    font-size: var(--font-size-sm);
}

.product__collection-label,
.product__collection-hidden {
    font-size: var(--font-size-xs);
    color: var(--color-muted);
}

.product__collection-link {
    font-weight: 600;
    color: var(--color-ink);
    text-decoration-thickness: 0.0625rem;
    text-underline-offset: 0.2em;
}

.product__price {
    display: grid;
    gap: var(--space-1);
}

.product__amount {
    font-family: var(--font-ui);
    font-size: var(--font-size-xl);
    font-weight: 600;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
}

.product__note {
    font-size: var(--font-size-xs);
    color: var(--color-muted);
}

.product__added {
    justify-self: stretch;
    max-width: 30rem;
}

.product__added:empty {
    margin-top: calc(-1 * var(--space-5));
}

.product__added a {
    font-weight: 600;
    white-space: nowrap;
}

.product__description {
    justify-self: stretch;
    max-width: var(--measure);
    padding-top: var(--space-5);
    border-top: 0.0625rem solid var(--color-edge);
}

.product__related {
    display: grid;
    gap: var(--space-5);
    margin-top: var(--space-8);
}

.product__related-title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: var(--font-size-xl);
    line-height: 1.15;
}

@media (min-width: 56rem) {
    .product__body {
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
        gap: var(--space-8);
    }

    .product__details {
        padding-top: var(--space-4);
    }
}
</style>
