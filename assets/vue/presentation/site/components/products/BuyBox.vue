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

const props = withDefaults(defineProps<{ variants: ShopVariant[]; cartUrl: string; outcome?: { status: string; count?: number } | null; busy?: boolean }>(), { outcome: null, busy: false });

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
const failed = computed(() => props.outcome !== null && props.outcome.status !== 'added');
const ringed = computed(() => (props.outcome ? failed.value : state.value === 'soldOut'));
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
        <div class="buy-box__buy">
            <div v-if="state !== 'soldOut' || cart" class="buy-box__row">
                <QuantityStepper v-if="state !== 'soldOut'" :id="`${id}-quantity`" v-model="quantity" :max="available" />
                <PillButton v-if="cart" class="buy-box__add" :disabled="state === 'soldOut'" :aria-busy="busy ? 'true' : null" data-test="add-to-cart" @click="busy || emit('add', { sku, quantity })">{{ $t(state === 'soldOut' ? 'product.soldOut' : 'product.add') }}</PillButton>
            </div>
            <p :class="['buy-box__line', { 'buy-box__line--ringed': ringed, 'buy-box__line--failed': failed }]" role="status">
                <span v-if="outcome" data-test="cart-added">
                    {{ $t(`product.${outcome.status}`, { count: outcome.count ?? 0 }, outcome.count ?? 0) }}
                    <a class="buy-box__basket" :href="cartUrl" data-test="see-cart">{{ $t('product.seeCart') }}</a>
                </span>
                <template v-else>
                    <span data-stock data-test="stock-state">{{ $t(state === 'soldOut' ? 'product.outOfStock' : `product.${state}`) }}</span>
                    <template v-if="inCart">{{ ' ' }}<span class="buy-box__in-cart" data-test="in-cart">{{ $t('product.inCart', { count: inCart }) }}</span></template>
                </template>
            </p>
        </div>
    </div>
</template>

<style scoped>
.buy-box {
    display: grid;
    gap: var(--space-4);
}

.buy-box__buy {
    display: grid;
    gap: var(--space-3);
}

.buy-box__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
}

.buy-box__add {
    flex: 1 0 auto;
}

.buy-box__line {
    position: relative;
    padding-left: var(--space-5);
    overflow-wrap: anywhere;
    font-family: var(--font-ui);
    font-size: var(--font-size-sm);
    color: var(--color-muted);
}

.buy-box__line::before {
    content: '';
    position: absolute;
    top: 0.5em;
    left: var(--space-1);
    width: 0.625rem;
    height: 0.625rem;
    background: var(--color-in-stock);
    border-radius: 50%;
}

.buy-box__line--ringed::before {
    background: transparent;
    border: 0.125rem solid var(--color-star);
}

.buy-box__line--failed {
    color: var(--color-ink);
}

.buy-box__basket {
    font-weight: 600;
    color: var(--color-ink);
    white-space: nowrap;
}

.buy-box__in-cart {
    margin-left: var(--space-3);
}
</style>
