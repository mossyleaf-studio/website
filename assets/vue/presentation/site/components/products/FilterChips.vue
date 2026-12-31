<script setup lang="ts">
import type { Filters } from '../../../../domain/pageTypes.ts';
import { Check, ChevronDown } from '@lucide/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import PillButton from '../shared/PillButton.vue';

const props = defineProps<{ filters: Filters }>();

const picker = ref<HTMLDetailsElement | null>(null);
const chosen = computed(() => props.filters.collections.find((item) => item.current));
const shut = () => {
    if (picker.value) picker.value.open = false;
};
const escape = () => {
    if (!picker.value?.open) return;
    shut();
    picker.value.querySelector('summary')?.focus();
};
const leave = ({ relatedTarget }: FocusEvent) => {
    if (relatedTarget instanceof Node && !picker.value?.contains(relatedTarget)) shut();
};
const pressOutside = ({ target }: Event) => {
    if (!(target instanceof Node && picker.value?.contains(target))) shut();
};

onMounted(() => document.addEventListener('pointerdown', pressOutside));
onBeforeUnmount(() => document.removeEventListener('pointerdown', pressOutside));
</script>

<template>
    <div class="catalogue__filters" data-filters>
        <nav :aria-label="$t('filter.categories')">
            <ul>
                <li v-for="item in filters.categories" :key="item.key ?? ''">
                    <PillButton :href="item.url" tone="paper" :aria-current="item.current ? 'true' : undefined" data-filter>
                        <Check v-if="item.current" class="catalogue__icon" aria-hidden="true" />
                        <span data-filter-label>{{ item.label }}</span>
                    </PillButton>
                </li>
            </ul>
        </nav>
        <details v-if="filters.collections.length" ref="picker" class="catalogue__picker" data-picker @keydown.esc="escape" @focusout="leave">
            <summary :class="['shop-prerender__pill', 'shop-prerender__pill--paper', { 'catalogue__chosen': chosen?.key }]">
                <span class="visually-hidden">{{ $t('filter.collections') }}: </span>
                <span data-picked>{{ chosen?.label }}</span>
                <ChevronDown class="catalogue__icon" aria-hidden="true" />
            </summary>
            <ul class="catalogue__options">
                <li v-for="item in filters.collections" :key="item.key ?? ''">
                    <a :href="item.url" :aria-current="item.current ? 'true' : undefined" data-filter>
                        <span data-filter-label>{{ item.label }}</span>
                        <template v-if="item.hidden">{{ ' ' }}<span class="catalogue__quiet" data-label>{{ $t('product.hidden') }}</span></template>
                    </a>
                </li>
            </ul>
        </details>
    </div>
</template>
