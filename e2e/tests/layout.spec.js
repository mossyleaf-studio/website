import { test } from '@playwright/test';
import { signIn } from './support/session.js';
import { expectCleanLayout } from './support/layout.js';

const PAGES = ['/', '/beta/note/', '/beta/fr/', '/beta/en/about', '/beta/fr/contact', '/beta/fr/category/prints', '/beta/fr/shop/moss-print', '/beta/fr/conventions', '/beta/fr/legal/terms', '/beta/fr/cart', '/admin/orders', '/admin/products', '/admin/texts', '/admin/links', '/admin/images', '/admin/conventions', '/admin/legal', '/admin/settings'];

for (const path of PAGES) {
    test(`nothing is cut off on ${path}`, async ({ page }) => {
        if (path !== '/') await signIn(page);
        await expectCleanLayout(page, path);
    });
}
