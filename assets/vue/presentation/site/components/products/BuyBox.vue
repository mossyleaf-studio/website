<script setup lang="ts">
import type { ShopVariant } from '../../../../domain/pageTypes.ts';
import type { CartLine } from '../../../../domain/salesTypes.ts';
import { CART } from '../../injections.ts';
import { computed, inject, ref, useId, watch } from 'vue';
import { quantityOf } from '../../../../domain/cart.ts';
import { PARTS, boundedQuantity, partOptions, preselectedVariant, variantAfterChoosing } from '../../../../domain/buying.ts';
import PillButton from '../shared/PillButton.vue';
import QuantityStepper from '../shared/QuantityStepper.vue';
import VariantPicker from './VariantPicker.vue';

const props = withDefaults(defineProps<{ variants: ShopVariant[]; busy?: boolean }>(), { busy: false });

const emit = defineEmits<{ add: [line: CartLine]; pick: [variant: ShopVariant | null] }>();

const cart = inject(CART, null);
const id = useId();
const sku = ref(preselectedVariant(props.variants)?.sku ?? '');
const quantity = ref(1);
const variant = computed(() => props.variants.find((entry) => entry.sku === sku.value) ?? null);
const available = computed(() => variant.value?.available ?? 0);
const state = computed(() => variant.value?.state ?? 'soldOut');
const inCart = computed(() => (cart ? quantityOf(cart.cart.value.lines, sku.value) : 0));
const picking = computed(() => props.variants.length > 1 || Boolean(props.variants[0]?.name));
const split = computed(() => Boolean(props.variants[0]?.format));
const options = computed(() => props.variants.map((entry) => ({ value: entry.sku, label: entry.name, mark: entry.soldOut ? 'soldOut' : null, disabled: entry.soldOut })));

const choose = (part: (typeof PARTS)[number], value: string | null) => {
    sku.value = variantAfterChoosing(props.variants, variant.value, part, value)?.sku ?? sku.value;
};

watch(variant, (value) => emit('pick', value));
watch(available, (max) => {
    quantity.value = boundedQuantity(quantity.value, max);
});
</script>

<template>
    <div class="buy-box" data-test="buy-box">
        <template v-if="split">
            <VariantPicker v-for="part in PARTS" :key="part" :model-value="variant?.[part] ?? ''" :legend="$t(`product.${part}`)" :options="partOptions(variants, variant, part)" :name="`${id}-${part}`" @update:model-value="choose(part, $event)" />
        </template>
        <VariantPicker v-else-if="picking" v-model="sku" :legend="$t('product.variants')" :options="options" :name="`${id}-variant`" />
        <p :class="['buy-box__stock', `buy-box__stock--${state}`]" aria-live="polite" data-stock data-test="stock-state">{{ $t(`product.${state}`) }}</p>
        <p v-if="inCart" class="buy-box__in-cart" data-test="in-cart">{{ $t('product.inCart', { count: inCart }) }}</p>
        <div v-if="state !== 'soldOut' || cart" class="buy-box__row">
            <QuantityStepper v-if="state !== 'soldOut'" :id="`${id}-quantity`" v-model="quantity" :max="available" />
            <PillButton v-if="cart" class="buy-box__add" :disabled="state === 'soldOut'" :aria-busy="busy ? 'true' : null" data-test="add-to-cart" @click="busy || emit('add', { sku, quantity })">{{ $t('product.add') }}</PillButton>
        </div>
    </div>
</template>

<style scoped>
.buy-box {
    display: grid;
    gap: var(--space-5);
    justify-items: start;
}

.buy-box__stock {
    font-family: var(--font-ui);
    font-size: var(--font-size-sm);
    font-weight: 600;
}

.buy-box__in-cart {
    font-family: var(--font-ui);
    font-size: var(--font-size-sm);
}

.buy-box__stock--lastPieces,
.buy-box__stock--soldOut {
    padding: 0 var(--space-2);
    background: var(--color-wash-star);
    border-radius: var(--radius-sm);
}

.buy-box__row {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--space-4);
}

.buy-box__add:disabled {
    color: var(--color-muted);
    background: var(--color-paper);
    border-style: dashed;
    cursor: not-allowed;
}
</style>
