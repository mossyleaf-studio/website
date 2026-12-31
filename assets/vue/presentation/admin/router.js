import { createRouter, createWebHistory } from 'vue-router';
import { anyFormDirty } from '../../application/useFormDirty.ts';
import { t } from '../../i18n/index.ts';
import ImagesPage from './pages/ImagesPage.vue';
import LinksPage from './pages/LinksPage.vue';
import NotFoundPage from './pages/NotFoundPage.vue';
import TextsPage from './pages/TextsPage.vue';

export const router = createRouter({
    history: createWebHistory('/admin/'),
    routes: [
        { path: '/', redirect: { name: 'orders' } },
        { path: '/texts', name: 'texts', component: TextsPage },
        { path: '/links', name: 'links', component: LinksPage },
        { path: '/images', name: 'images', component: ImagesPage },
        {
            path: '/orders',
            children: [
                { path: '', name: 'orders', component: () => import('./pages/OrdersPage.vue') },
                { path: ':id', name: 'order', component: () => import('./pages/OrderPage.vue'), props: true },
            ],
        },
        {
            path: '/products',
            children: [
                { path: '', name: 'products', component: () => import('./pages/ProductsPage.vue') },
                { path: ':id', name: 'product', component: () => import('./pages/ProductPage.vue'), props: true },
            ],
        },
        { path: '/conventions', name: 'conventions', component: () => import('./pages/ConventionsPage.vue') },
        { path: '/legal', name: 'legal', component: () => import('./pages/LegalPage.vue') },
        { path: '/settings', name: 'settings', component: () => import('./pages/ShippingPage.vue') },
        { path: '/changelog', name: 'changelog', component: () => import('./pages/ChangelogPage.vue') },
        { path: '/:path(.*)*', name: 'not-found', component: NotFoundPage },
    ],
});

router.beforeEach((to, from) => to.path === from.path || !anyFormDirty() || window.confirm(t('admin.leave')));
window.addEventListener('beforeunload', (event) => {
    if (anyFormDirty()) event.preventDefault();
});
