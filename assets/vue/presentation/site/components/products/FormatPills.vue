<script setup lang="ts">
import type { ProductFormat } from '../../../../domain/pageTypes.ts';
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { priceLabel } from '../../../../i18n/money.ts';
import PillButton from '../shared/PillButton.vue';

defineProps<{ formats: ProductFormat[] }>();

const { t, locale } = useI18n();
const legend = useId();
const tone = (format: ProductFormat) => {
    if (format.current) return 'meadow';

    return format.soldOut ? 'sold-out' : 'paper';
};
</script>

<template>
    <div class="format-pills" data-formats>
        <p :id="legend" class="format-pills__legend">{{ $t('product.formats') }}</p>
        <ul class="format-pills__list" :aria-labelledby="legend">
            <li v-for="format in formats" :key="format.url">
                <PillButton :href="format.url" :tone="tone(format)" :aria-current="format.current ? 'page' : undefined">
                    <span class="format-pills__name">{{ format.label }}</span>
                    <template v-if="!format.current">
                        <span class="format-pills__bar" aria-hidden="true" />
                        {{ ' ' }}
                        <span class="format-pills__price">{{ format.soldOut ? $t('product.soldOut') : priceLabel(t, format.price, locale, format.priceVaries ?? false) }}</span>
                    </template>
                </PillButton>
            </li>
        </ul>
    </div>
</template>

<style scoped>
.format-pills {
    display: grid;
    gap: var(--space-2);
}

.format-pills__legend {
    font-family: var(--font-ui);
    font-size: var(--font-size-sm);
    font-weight: 600;
}

.format-pills__list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
}

.format-pills__list li {
    display: flex;
    max-width: 100%;
}

.format-pills__name {
    min-width: 0;
}

.format-pills__bar {
    align-self: stretch;
    border-left: 0.0625rem solid var(--color-ink);
}

.format-pills__price {
    overflow-wrap: break-word;
    text-transform: lowercase;
}
</style>
