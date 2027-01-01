<script setup lang="ts">
import type { Card } from '../../../../domain/pageTypes.ts';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { priceLabel } from '../../../../i18n/money.ts';
import TapeLabel from '../shared/TapeLabel.vue';

const props = withDefaults(defineProps<{ product: Card; eager?: boolean }>(), { eager: false });

const { t, locale } = useI18n();
const price = computed(() => priceLabel(t, props.product.price, locale.value, props.product.priceVaries ?? false).split(/([.,]\d{2}(?!\d))/));
</script>

<template>
    <a :class="['product-card', { 'product-card--sold-out': product.soldOut }]" :href="product.url" data-test="product-card">
        <img
            v-if="product.image"
            class="product-card__photo"
            :src="product.image.src"
            :srcset="product.image.srcset"
            sizes="(min-width: 87.5rem) 16rem, (min-width: 56rem) 20vw, (min-width: 40rem) 33vw, 50vw"
            :alt="product.image.alt"
            :width="product.image.width"
            :height="product.image.height"
            :loading="eager ? 'eager' : 'lazy'"
            :fetchpriority="eager ? 'high' : undefined"
        />
        <span v-else class="product-card__photo" />
        <span class="product-card__title" :title="product.title" data-card-title>{{ product.title }}</span>
        <span class="product-card__price" data-card-price>{{ price[0] }}<span class="product-card__cents">{{ price[1] }}</span>{{ price[2] }}</span>
        <span v-if="product.soldOut || product.hidden" class="product-card__labels">
            <TapeLabel v-if="product.soldOut" class="product-card__sold" tone="blossom">{{ $t('product.soldOut') }}</TapeLabel>
            <TapeLabel v-if="product.hidden" class="product-card__hidden" tone="leaf">{{ $t('product.hidden') }}</TapeLabel>
        </span>
    </a>
</template>

<style scoped>
.product-card {
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: var(--space-1);
    color: var(--color-ink);
    text-decoration: none;
    border-radius: var(--radius-photo);
    transition: translate var(--transition), rotate var(--transition);
}

.product-card:focus-visible {
    outline-offset: 0.375rem;
}

.product-card__photo {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    margin-bottom: var(--space-2);
    object-fit: cover;
    object-position: center;
    background: var(--color-meadow);
    border-radius: var(--radius-photo);
}

.product-card__title {
    display: -webkit-box;
    overflow: hidden;
    font-size: var(--font-size);
    line-height: 1.35;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    text-decoration-thickness: 0.0625rem;
    text-underline-offset: 0.2em;
}

.product-card:hover .product-card__title {
    text-decoration-line: underline;
}

.product-card--sold-out img.product-card__photo {
    opacity: 0.6;
}

.product-card__price {
    font-family: var(--font-display);
    font-size: var(--font-size-lg);
    font-weight: 600;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
}

.product-card__cents {
    font-size: 0.68em;
}

.product-card__labels {
    position: absolute;
    top: 0;
    right: -0.5rem;
    left: -0.5rem;
    display: flex;
    flex-direction: row-reverse;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: var(--space-2) var(--space-1);
    pointer-events: none;
}

.product-card__labels .product-card__sold {
    rotate: 6deg;
}

.product-card__hidden {
    margin-right: auto;
}

@media (max-width: 39.999rem) {
    .product-card__labels .product-card__sold {
        padding: var(--space-1) var(--space-3);
        font-size: var(--font-size-xs);
    }
}

@media (prefers-reduced-motion: no-preference) {
    .product-card:hover {
        translate: 0 -0.375rem;
        rotate: 1.5deg;
    }
}
</style>
