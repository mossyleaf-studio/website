<script setup lang="ts">
import { CART, provided } from '../../injections.ts';
import { ShoppingBag } from '@lucide/vue';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import PillButton from '../shared/PillButton.vue';

withDefaults(defineProps<{ url: string; current?: boolean }>(), { current: false });

const { t } = useI18n();
const { units } = provided(CART);
const announcement = ref('');

watch(units, (count) => {
    announcement.value = t('cart.announce', { count }, count);
});
</script>

<template>
    <div class="cart-link">
        <PillButton class="cart-link__link" :href="url" :aria-current="current ? 'page' : undefined" data-test="cart-link">
            <ShoppingBag class="cart-link__icon" aria-hidden="true" />
            <span>{{ $t('cart.link') }}</span>
            <span aria-hidden="true" data-test="cart-count">{{ units }}</span>
            <span class="visually-hidden">{{ $t('cart.units', { count: units }, units) }}</span>
        </PillButton>
        <span class="visually-hidden" role="status" data-test="cart-announcement">{{ announcement }}</span>
    </div>
</template>

<style scoped>
.cart-link .cart-link__link:not([aria-current]) {
    background: transparent;
}

.cart-link .cart-link__link:not([aria-current]):hover {
    background: var(--color-hover-paper);
}

.cart-link__icon {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
}

.cart-link__link span {
    font-variant-numeric: tabular-nums;
}

.cart-link .cart-link__link {
    white-space: nowrap;
}

@media (max-width: 39.999rem) {
    .cart-link .cart-link__link {
        gap: var(--space-1);
        padding-inline: var(--space-2);
    }
}

@media (max-width: 30rem) {
    .site-header__bar:not(.site-header__bar--wordmark) .cart-link__icon {
        display: none;
    }
}

@media (max-width: 24rem) {
    .cart-link__icon {
        display: none;
    }
}
</style>
