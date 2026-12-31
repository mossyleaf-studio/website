<script setup lang="ts">
import type { Layout, PageData } from '../../domain/pageTypes.ts';
import { NAVIGATION } from './injections.ts';
import { computed, provide } from 'vue';
import ShopLayout from './components/layout/ShopLayout.vue';
import AboutPage from './pages/AboutPage.vue';
import CartPage from './pages/CartPage.vue';
import CataloguePage from './pages/CataloguePage.vue';
import CheckoutPage from './pages/CheckoutPage.vue';
import ConventionsPage from './pages/ConventionsPage.vue';
import ContactPage from './pages/ContactPage.vue';
import HomePage from './pages/HomePage.vue';
import LegalPage from './pages/LegalPage.vue';
import NotFoundPage from './pages/NotFoundPage.vue';
import OrderPage from './pages/OrderPage.vue';
import ProductPage from './pages/ProductPage.vue';

const props = defineProps<{ layout: Layout; data: PageData }>();

provide(NAVIGATION, props.layout.navigation);
const banner = computed(() => (props.data.page === 'home' ? props.data.featured : null));
const home = computed(() => props.layout.navigation.find((entry) => entry.key === 'home')?.url ?? '');
</script>

<template>
    <ShopLayout :layout="layout" :home="home" :cart-current="data.page === 'cart'" :banner="banner">
        <HomePage v-if="data.page === 'home'" :data="data" />
        <CataloguePage v-else-if="data.page === 'shop' || data.page === 'category' || data.page === 'collection'" :data="data" :home="home" />
        <ProductPage v-else-if="data.page === 'product'" :data="data" :home="home" :cart-url="layout.cartUrl" />
        <CartPage v-else-if="data.page === 'cart'" :data="data" :home="home" />
        <CheckoutPage v-else-if="data.page === 'checkout'" :data="data" />
        <OrderPage v-else-if="data.page === 'order'" :data="data" :cart-url="layout.cartUrl" />
        <AboutPage v-else-if="data.page === 'about'" :data="data" />
        <ConventionsPage v-else-if="data.page === 'conventions'" :data="data" />
        <LegalPage v-else-if="data.page === 'legal'" :data="data" />
        <ContactPage v-else-if="data.page === 'contact'" :data="data" />
        <NotFoundPage v-else :home="home" />
    </ShopLayout>
</template>
