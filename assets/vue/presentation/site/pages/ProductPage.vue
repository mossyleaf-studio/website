<script setup lang="ts">
import type { ProductData, ShopVariant } from '../../../domain/pageTypes.ts';
import type { CartLine } from '../../../domain/salesTypes.ts';
import { RESERVATION, provided } from '../injections.ts';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Breadcrumb from '../components/products/Breadcrumb.vue';
import BuyBox from '../components/products/BuyBox.vue';
import FormatPills from '../components/products/FormatPills.vue';
import Markdown from '../components/shared/Markdown.vue';
import PaperSheet from '../components/shared/PaperSheet.vue';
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
    const outcome = await reservation.add(line);
    if (picked.value?.sku === line.sku) added.value = outcome;
    busy.value = false;
};

const { t, locale } = useI18n();
const trail = computed(() => [{ label: t('nav.home'), url: props.home }, { label: props.data.category.label, url: props.data.category.url }, { label: props.data.title }]);
const picked = ref<ShopVariant | null>(preselectedVariant(props.data.variants));
const price = computed(() => (picked.value ? formatPrice(picked.value.price, locale.value) : priceLabel(t, props.data.price, locale.value, props.data.priceVaries ?? false)).split(/([.,]\d{2}(?!\d))/));
const pick = (variant: ShopVariant | null) => {
    picked.value = variant;
    added.value = null;
};
</script>

<template>
    <article class="product">
        <Breadcrumb :items="trail" />
        <div class="product__body">
            <ProductGallery :photos="data.photos" :sold-out="data.soldOut" />
            <PaperSheet class="product__panel">
                <TapeLabel v-if="data.collection" class="product__tape" data-collection-tape>{{ data.collection.label }}</TapeLabel>
                <p v-if="data.hidden" class="product__hidden" data-hidden>
                    <TapeLabel tone="leaf">{{ $t('product.hidden') }}</TapeLabel>
                    <span>{{ $t('product.hiddenNote') }}</span>
                </p>
                <h1 class="product__title">{{ data.title }}</h1>
                <div class="product__price">
                    <p class="product__amount" aria-live="polite" aria-atomic="true" data-price>{{ price[0] }}<span class="product__cents">{{ price[1] }}</span>{{ price[2] }}</p>
                    <p v-if="data.priceNote" class="product__note" data-price-note>{{ data.priceNote }}</p>
                </div>
                <FormatPills v-if="data.formats" :formats="data.formats" />
                <BuyBox :variants="data.variants" :cart-url="cartUrl" :outcome="added" :busy="busy" @add="add" @pick="pick" />
                <Markdown v-if="data.description.length" class="product__description" data-description :nodes="data.description" />
                <dl v-if="data.collection || data.facts" class="product__facts">
                    <div v-if="data.collection" class="product__fact" data-product-collection>
                        <dt>{{ $t('product.collection') }}</dt>
                        <dd>
                            <a class="product__collection-link" :href="data.collection.url">{{ data.collection.label }}</a>
                            <template v-if="data.collection.hidden">{{ ' ' }}<span class="product__collection-hidden" data-label>{{ $t('product.hidden') }}</span></template>
                        </dd>
                    </div>
                    <div v-for="(fact, index) in data.facts" :key="index" class="product__fact" data-fact>
                        <dt>{{ fact.label }}</dt>
                        <dd>{{ fact.value }}</dd>
                    </div>
                </dl>
            </PaperSheet>
        </div>
        <section v-if="data.related.length" class="product__related" aria-labelledby="related-title" data-related>
            <h2 id="related-title" class="product__related-title">{{ $t('product.related') }}</h2>
            <ProductGrid :products="data.related" />
        </section>
    </article>
</template>

<style scoped>
.product {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
}

.product__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
    align-items: start;
}

.product__panel {
    --sheet-padding: 2.25rem 1.25rem var(--space-4);

    min-width: 0;
}

.product .product__tape {
    position: absolute;
    bottom: calc(100% - 1.25rem);
    left: 1.25rem;
    max-width: calc(100% - 2.5rem);
    padding: 0.375rem 1.25rem;
    line-height: 1.4;
    box-shadow: none;
    overflow-wrap: anywhere;
    white-space: normal;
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
    font-size: var(--font-size-title);
    line-height: 1.08;
    text-wrap: balance;
}

.product__price {
    display: grid;
    gap: var(--space-1);
}

.product__amount {
    font-family: var(--font-display);
    font-size: var(--font-size-xl);
    font-weight: 600;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
}

.product__cents {
    font-size: 0.68em;
}

.product__note {
    font-size: var(--font-size-xs);
    color: var(--color-muted);
}

.product__description {
    max-width: var(--measure);
    overflow-wrap: anywhere;
}

.product__facts {
    margin: 0;
    overflow-wrap: anywhere;
}

.product__fact {
    display: grid;
    grid-template-columns: 7.5rem minmax(0, 1fr);
    align-items: baseline;
    gap: var(--space-4);
    padding-block: 0.625rem;
    border-top: 0.0625rem solid var(--color-edge);
}

.product__facts dt {
    min-width: 0;
    color: var(--color-muted);
}

.product__collection-hidden {
    font-size: var(--font-size-xs);
    color: var(--color-muted);
}

.product__facts dd {
    min-width: 0;
    margin: 0;
}

.product__collection-link {
    color: var(--color-ink);
    text-decoration-thickness: 0.0625rem;
    text-underline-offset: 0.2em;
}

.product__related {
    display: grid;
    gap: var(--space-5);
    margin-top: var(--space-8);
}

.product__related-title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: var(--font-size-section);
    line-height: 1.15;
}

@media (min-width: 56rem) {
    .product__body {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0;
    }

    .product__panel {
        --sheet-padding: 2.5rem 2.5rem var(--space-5);

        margin-top: var(--space-7);
        margin-left: -3.5rem;
    }
}
</style>
