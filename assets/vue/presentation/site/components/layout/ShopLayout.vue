<script setup lang="ts">
import type { Art, Layout } from '../../../../domain/pageTypes.ts';
import { RESERVATION, provided } from '../../injections.ts';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { issueNotices } from '../../../../i18n/cartNotices.ts';
import AnnouncementBar from './AnnouncementBar.vue';
import CartLink from './CartLink.vue';
import DraftBanner from './DraftBanner.vue';
import Notice from '../shared/Notice.vue';
import SiteFooter from './SiteFooter.vue';
import SiteHeader from './SiteHeader.vue';

withDefaults(defineProps<{ layout: Layout; home: string; cartCurrent?: boolean; banner?: Art | null }>(), { cartCurrent: false, banner: null });

const { t, locale } = useI18n();
const reservation = provided(RESERVATION);
const stockAlert = computed(() => issueNotices(reservation.alert.value, t, locale.value));
const draft = computed(() => ({ region: t('draft.region'), title: t('draft.title'), text: t('draft.text'), shop: t('draft.shop'), note: t('draft.note'), admin: t('draft.admin') }));
</script>

<template>
    <div :class="['shop-layout', { 'shop-layout--preview': layout.draft }]">
        <a class="shop-layout__skip" href="#main">{{ $t('layout.skip') }}</a>
        <DraftBanner v-if="layout.draft" current="shop" :links="layout.draft" :labels="draft" />
        <AnnouncementBar :text="layout.announcement" />
        <SiteHeader :class="{ 'shop-layout__header--flush': banner }" :home="home" :studio-name="layout.studioName" :logo="layout.logo" :navigation="layout.navigation" :languages="layout.languages">
            <template #end>
                <CartLink :url="layout.cartUrl" :current="cartCurrent" />
            </template>
        </SiteHeader>
        <img v-if="banner" class="shop-layout__banner" :src="banner.url" :alt="banner.alt" :width="banner.width" :height="banner.height" fetchpriority="high" />
        <main id="main" class="shop-layout__main" tabindex="-1">
            <div class="shop-layout__alert" role="status">
                <Notice v-if="stockAlert.length" tone="error" :title="$t('cart.issues.title')" data-test="stock-alert">
                    <p v-for="text in stockAlert" :key="text">{{ text }}</p>
                    <p v-if="!cartCurrent"><a :href="layout.cartUrl" data-test="stock-alert-cart">{{ $t('product.seeCart') }}</a></p>
                </Notice>
            </div>
            <slot />
        </main>
        <SiteFooter :studio-name="layout.studioName" :intro="layout.intro" :links="layout.footer.links" :legal="layout.footer.legal" :navigation="layout.navigation" />
    </div>
</template>

<style scoped>
.shop-layout {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
}

.shop-layout__skip {
    position: absolute;
    top: var(--space-2);
    left: var(--space-2);
    z-index: var(--z-skip);
    padding: var(--space-2) var(--space-4);
    color: var(--color-ink);
    background: var(--color-paper);
    border: var(--border-strong);
    border-radius: var(--radius-pill);
    translate: 0 -200%;
}

.shop-layout__skip:focus-visible {
    translate: none;
}

.shop-layout__main {
    flex: 1 0 auto;
    width: 100%;
    max-width: calc(var(--page) + 2 * var(--page-gutter));
    margin-inline: auto;
    padding: var(--space-7) var(--page-gutter) var(--space-8);
}

.shop-layout .shop-layout__header--flush {
    --deckle: 0rem;
}

.shop-layout__banner {
    flex: none;
    width: 100%;
    height: auto;
    background: linear-gradient(var(--color-bark) 0 0) top / 100% max(4px, 0.45vw) no-repeat;
}

.shop-layout__banner + .shop-layout__main {
    padding-top: 1.75rem;
}

.shop-layout__alert:not(:empty) ~ :slotted(*) {
    --crumb-top: 0rem;
}

.shop-layout--preview .shop-layout__main {
    scroll-margin-top: 7rem;
}

.shop-layout__alert {
    max-width: 44rem;
}

.shop-layout__alert:not(:empty) {
    margin-bottom: var(--space-6);
}

.shop-layout__alert a {
    font-weight: 600;
}

.shop-layout__main:focus {
    outline: none;
}

@media (min-width: 40rem) {
    .shop-layout__banner + .shop-layout__main {
        padding-top: 2.75rem;
    }
}
</style>
