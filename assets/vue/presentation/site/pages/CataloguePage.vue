<script setup lang="ts">
import type { CatalogueData } from '../../../domain/pageTypes.ts';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import Breadcrumb from '../components/products/Breadcrumb.vue';
import FilterChips from '../components/products/FilterChips.vue';
import ProductGrid from '../components/products/ProductGrid.vue';
import TapeLabel from '../components/shared/TapeLabel.vue';

const props = defineProps<{ data: CatalogueData; home: string }>();

const { t } = useI18n();
const trail = computed(() => [
    { label: t('nav.home'), url: props.home },
    ...(props.data.page === 'shop' ? [{ label: t('catalogue.crumb') }] : [{ label: t('catalogue.crumb'), url: props.data.shopUrl }, { label: props.data.title }]),
]);
</script>

<template>
    <div class="catalogue">
        <Breadcrumb :items="trail" />
        <div class="catalogue__head">
            <p v-if="data.collection?.hidden" class="catalogue__hidden" data-hidden>
                <TapeLabel tone="leaf">{{ $t('product.hidden') }}</TapeLabel>
            </p>
            <h1 class="catalogue__title">{{ data.title }}</h1>
            <p class="catalogue__count" data-count>{{ $t('catalogue.count', { count: data.products.length }, data.products.length) }}</p>
        </div>
        <FilterChips v-if="data.filters" :filters="data.filters" />
        <p v-if="data.products.length === 0" data-empty>{{ $t('catalogue.empty') }}</p>
        <ProductGrid v-else :products="data.products" eager />
    </div>
</template>
