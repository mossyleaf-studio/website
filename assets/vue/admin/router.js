import { createRouter, createWebHistory } from 'vue-router';
import { anyFormDirty } from '../composables/useFormDirty.js';
import { t } from '../i18n/index.js';
import ImagesPage from '../presentation/admin/pages/ImagesPage.vue';
import LinksPage from '../presentation/admin/pages/LinksPage.vue';
import NotFoundPage from '../presentation/admin/pages/NotFoundPage.vue';
import TextsPage from '../presentation/admin/pages/TextsPage.vue';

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
                { path: '', name: 'orders', component: () => import('../presentation/admin/pages/OrdersPage.vue') },
                { path: ':id', name: 'order', component: () => import('../presentation/admin/pages/OrderPage.vue'), props: true },
            ],
        },
        {
            path: '/products',
            children: [
                { path: '', name: 'products', component: () => import('../presentation/admin/pages/ProductsPage.vue') },
                { path: ':id', name: 'product', component: () => import('../presentation/admin/pages/ProductPage.vue'), props: true },
            ],
        },
        { path: '/conventions', name: 'conventions', component: () => import('../presentation/admin/pages/ConventionsPage.vue') },
        { path: '/legal', name: 'legal', component: () => import('../presentation/admin/pages/LegalPage.vue') },
        { path: '/settings', name: 'settings', component: () => import('../presentation/admin/pages/ShippingPage.vue') },
        { path: '/:path(.*)*', name: 'not-found', component: NotFoundPage },
    ],
});

router.beforeEach((to, from) => to.path === from.path || !anyFormDirty() || window.confirm(t('admin.leave')));
window.addEventListener('beforeunload', (event) => {
    if (anyFormDirty()) event.preventDefault();
});
