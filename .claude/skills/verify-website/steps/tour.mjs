export default async ({ expect, page, signIn, visitor, shot, mails, clearMails, browser }) => {
    const failed = [];
    const step = async (name, fn) => {
        try {
            await fn();
            console.log(`ok   ${name}`);
        } catch (error) {
            failed.push(name);
            console.log(`FAIL ${name}: ${error.message.split('\n').slice(0, 3).join(' | ')}`);
            await shot(`FAIL-${name}`).catch(() => {});
        }
    };
    const t = (from, id) => from.getByTestId(id);
    const bar = t(page, 'publish-bar');
    const publish = async (button) => {
        await bar.getByRole('button', { name: button }).click();
        await page.getByRole('alertdialog').getByRole('button', { name: button }).click();
    };
    const fern = '/app/e2e/tests/fixtures/fern.png';
    const logo = '/app/e2e/tests/fixtures/logo.png';
    const gone = async (from, url) => (await from.request.get(url, { maxRedirects: 0 })).status();

    const guest = await visitor();
    await step('public-closed-door', async () => {
        await guest.goto('/');
        await expect(guest.getByRole('heading', { level: 1 })).toHaveText('mossyleaf.studio');
        await expect(guest.getByRole('heading', { name: 'The website is still growing' })).toBeVisible();
        await expect(guest.getByRole('link', { name: 'Etsy' })).toBeVisible();
        await shot('01-note-closed', guest);
        expect(await gone(guest, '/en/')).toBe(302);
        expect(await gone(guest, '/en/cart')).toBe(302);
        expect(await gone(guest, '/api/shop/en/quote')).toBe(404);
    });
    await step('admin-needs-sign-in', async () => {
        await guest.goto('/beta/en/');
        await expect(guest.locator('input[name="username"]')).toBeVisible();
    });

    await signIn();
    await step('admin-frame', async () => {
        await expect(page.getByRole('heading', { level: 1, name: 'Orders' })).toBeVisible();
        for (const entry of ['Orders', 'Products', 'Conventions', 'Shipping', 'Texts', 'Links', 'Images', 'Legal pages']) {
            await expect(page.getByRole('link', { name: entry, exact: true }).first()).toBeVisible();
        }
        await expect(page.getByText('editor@mossyleaf.test')).toBeVisible();
        await expect(page.getByRole('link', { name: 'Public site' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Account mossyleaf.studio' })).toBeVisible();
    });
    await step('admin-publish-bar', async () => {
        await expect(t(bar, 'publish-state')).toHaveAttribute('data-open', 'false');
        await expect(bar).toContainText('The shop is closed');
        await expect(t(bar, 'publish-preview')).toBeVisible();
        await expect(t(page, 'publish-ready-count')).toBeVisible();
        await expect(t(page, 'readiness-products').or(t(page, 'publish-blocked')).or(t(page, 'publish-readiness').getByRole('list')).first()).toBeAttached();
        await bar.getByRole('button', { name: 'Publish' }).click();
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await page.waitForTimeout(500);
        await shot('02-publish-dialog');
        await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
    });
    await step('admin-orders-empty', async () => {
        await page.goto('/admin/orders');
        await expect(t(page, 'orders-empty')).toBeVisible();
        await shot('03-orders-empty');
    });
    await step('admin-products', async () => {
        await page.goto('/admin/products');
        await expect(t(page, 'product-row')).toHaveCount(9);
        await expect(t(page, 'product-search')).toBeVisible();
        await t(page, 'product-search').fill('moss');
        await expect(t(page, 'product-row')).toHaveCount(1);
        await t(page, 'product-search').fill('zzzz');
        await expect(t(page, 'products-no-match')).toBeVisible();
        await t(page, 'product-search').fill('');
        await expect(t(page, 'product-category-filter')).toBeVisible();
        await expect(t(page, 'product-collection-filter')).toBeVisible();
        await expect(t(page, 'product-picked').first()).toBeVisible();
        await expect(t(page, 'product-retired').first()).toBeVisible();
        await t(page, 'select-row').first().check();
        await expect(t(page, 'selection-bar')).toBeVisible();
        await shot('04-products-selected');
        await page.keyboard.press('Escape');
        await expect(t(page, 'selection-bar')).toHaveCount(0);
    });
    await step('admin-category-dialog', async () => {
        await t(page, 'category-names-open').click();
        await expect(t(page, 'category-names')).toBeVisible();
        await expect(t(page, 'category-move-down').first()).toBeVisible();
        await expect(t(page, 'category-names-save')).toBeVisible();
        await page.waitForTimeout(500);
        await shot('05-category-names');
        
        await page.keyboard.press('Escape');
    });
    await step('admin-collection-dialog', async () => {
        await t(page, 'collections-open').click();
        await expect(t(page, 'collection-settings')).toBeVisible();
        await expect(t(page, 'collection-shown').first()).toBeVisible();
        await expect(t(page, 'collections-save')).toBeVisible();
        await page.waitForTimeout(500);
        await shot('06-collections');
        await page.keyboard.press('Escape');
    });
    await step('admin-product-page', async () => {
        await page.goto('/admin/products');
        await page.locator('[data-test="product-row"][data-reference="PRT-001"]').getByRole('button', { name: /^Actions/ }).click();
        await t(page, 'product-edit').click();
        for (const id of ['product-form', 'product-photos', 'product-visibility', 'product-pick', 'product-mossytrunk', 'product-preview']) await expect(t(page, id)).toBeVisible();
        await expect(t(page, 'product-variant').first()).toBeVisible();
        const photos = await t(page, 'photo-card').count();
        await t(page, 'photo-upload').setInputFiles(fern);
        await expect(t(page, 'photo-card')).toHaveCount(photos + 1);
        await expect(t(page, 'photo-cover')).toBeVisible();
        await shot('07-product-page');
        await page.goto('/admin/products/00000000-0000-0000-0000-000000000000');
        await expect(t(page, 'product-not-found')).toBeVisible();
    });
    await step('admin-conventions', async () => {
        await page.goto('/admin/conventions');
        await expect(t(page, 'convention-row')).toHaveCount(3);
        await t(page, 'convention-add').click();
        await expect(t(page, 'convention-editor')).toBeVisible();
        await page.waitForTimeout(500);
        await shot('08-convention-editor');
        await page.keyboard.press('Escape');
    });
    await step('admin-shipping', async () => {
        await page.goto('/admin/settings');
        await expect(t(page, 'shipping-hint')).toBeVisible();
        for (const zone of ['france', 'eu', 'world']) {
            await expect(t(page, `zone-${zone}`)).toBeVisible();
            await expect(t(page, `zone-${zone}-price`)).toBeVisible();
            await expect(t(page, `zone-${zone}-save`)).toBeVisible();
        }
        await shot('09-shipping');
    });
    await step('admin-texts', async () => {
        await page.goto('/admin/texts');
        for (const id of ['section-logo', 'section-fonts', 'section-identity', 'section-home-note', 'section-about', 'section-gallery', 'section-shop-notes']) await expect(t(page, id)).toBeVisible();
        await t(page, 'section-logo').locator('input[type="file"]').setInputFiles(logo);
        await expect(t(page, 'section-logo').getByRole('button', { name: 'Remove the logo' })).toBeVisible();
        await shot('10-texts');
        await t(page, 'section-logo').getByRole('button', { name: 'Remove the logo' }).click();
    });
    await step('admin-links', async () => {
        await page.goto('/admin/links');
        await expect(t(page, 'link-row')).toHaveCount(2);
        await page.getByRole('button', { name: 'Add a link' }).click();
        await expect(t(page, 'link-editor')).toBeVisible();
        await page.waitForTimeout(500);
        await shot('11-link-editor');
        await page.locator('input[name="url"]').fill('https://example.org');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await shot('11-link-discard');
        await page.getByRole('alertdialog').getByRole('button').last().click();
    });
    await step('admin-images', async () => {
        await page.goto('/admin/images');
        await page.locator('input[type="file"]').setInputFiles(fern);
        await expect(t(page, 'artwork-card')).toHaveCount(1);
        await expect(t(page, 'artwork-card').getByRole('button', { name: /^Actions/ })).toBeVisible();
        await shot('12-images');
    });
    await step('admin-legal', async () => {
        await page.goto('/admin/legal');
        for (const kind of ['terms', 'legal-notice', 'privacy-policy']) await expect(t(page, `legal-tab-${kind}`)).toBeVisible();
        await t(page, 'legal-tab-privacy-policy').click();
        await expect(t(page, 'legal-form')).toBeVisible();
        await expect(t(page, 'legal-preview')).toBeVisible();
        await shot('13-legal');
    });
    await step('admin-not-found', async () => {
        await page.goto('/admin/nowhere');
        await expect(page.getByText('This page wandered off')).toBeVisible();
        await shot('14-admin-404');
    });

    await step('preview-note', async () => {
        await page.goto('/beta/note/');
        await expect(page.getByRole('complementary', { name: 'Draft preview' })).toBeVisible();
        await shot('15-preview-note');
    });
    await step('preview-home', async () => {
        await page.goto('/beta/en/');
        await expect(page.getByRole('complementary', { name: 'Draft preview' })).toBeVisible();
        await expect(page.locator('[data-picks]')).toBeVisible();
        await expect(page.locator('[data-latest]')).toBeVisible();
        await expect(page.getByRole('link', { name: 'More about the studio' })).toBeVisible();
        await expect(t(page, 'collection-tile').first()).toBeVisible();
        await expect(t(page, 'category-pill').first()).toBeVisible();
        await expect(t(page, 'convention-ticket').first()).toBeVisible();
        await expect(page.getByRole('link', { name: 'All the conventions' })).toBeVisible();
        await shot('16-preview-home');
    });
    await step('preview-catalogue', async () => {
        await page.goto('/beta/en/category/prints');
        await expect(t(page, 'product-card').first()).toBeVisible();
        await expect(page.locator('[data-filters]')).toBeVisible();
        await page.goto('/beta/en/collection/autumn-market');
        await expect(page.locator('[data-hidden]')).toBeVisible();
        await shot('17-preview-collection-hidden');
    });
    await step('preview-product', async () => {
        await page.goto('/beta/en/shop/dew-greeting-card');
        await expect(page.getByText('Visitors don’t see this product')).toBeVisible();
        await page.goto('/beta/en/shop/leaf-sticker-pack');
        await expect(page.locator('[data-breadcrumb]')).toBeVisible();
        await expect(t(page, 'buy-box')).toBeVisible();
        await expect(t(page, 'stock-state')).toBeVisible();
        await expect(page.getByRole('spinbutton', { name: 'Quantity' })).toBeVisible();
        await shot('18-preview-product');
    });
    await step('preview-pages', async () => {
        for (const [url, assertion] of [
            ['/beta/en/conventions', (p) => expect(t(p, 'convention-ticket').first()).toBeVisible()],
            ['/beta/en/about', (p) => expect(p.locator('[data-paragraphs]')).toBeVisible()],
            ['/beta/en/contact', (p) => expect(t(p, 'contact-form')).toBeVisible()],
            ['/beta/en/legal/terms', (p) => expect(t(p, 'legal-page')).toBeVisible()],
            ['/beta/en/nowhere', (p) => expect(p.getByRole('heading', { name: 'Page not found' })).toBeVisible()],
        ]) {
            await page.goto(url);
            await assertion(page);
            await shot(`19-preview${url.replaceAll('/', '-')}`);
        }
    });
    await step('preview-cart-empty-and-checkout-validation', async () => {
        await page.goto('/beta/en/cart');
        await page.evaluate(() => localStorage.removeItem('mossyleaf.cart'));
        await page.reload();
        await expect(t(page, 'cart-empty')).toBeVisible();
        await page.goto('/beta/en/checkout');
        await shot('20-preview-checkout-empty');
    });

    await step('publish', async () => {
        await page.goto('/admin/texts');
        await publish('Publish');
        await expect(t(bar, 'publish-state')).toHaveAttribute('data-open', 'true');
        await expect(bar).toContainText('The shop is open');
    });

    const buyer = await visitor();
    await step('public-home-menu-language', async () => {
        await buyer.goto('/');
        await expect(buyer).toHaveURL(/\/en\/$/);
        await expect(buyer.getByRole('link', { name: 'Skip to content' })).toBeAttached();
        await expect(t(buyer, 'cart-link')).toBeVisible();
        await buyer.locator('#shop header.site-header [data-menu="categories"]').click();
        await expect(buyer.locator('#shop header.site-header [data-categories] a').first()).toBeVisible();
        await shot('21-public-menu', buyer);
        await buyer.keyboard.press('Escape');
        await buyer.locator('#shop header.site-header [data-menu="collections"]').click();
        await expect(buyer.locator('#shop [data-collections]').getByRole('link')).toHaveText(['Forest critters']);
        await buyer.keyboard.press('Escape');
        await expect(buyer.locator('#shop footer [data-legal]')).toBeVisible();
        await expect(buyer.locator('#shop footer [data-links]')).toBeVisible();
        await buyer.locator('#shop [data-languages] a', { hasText: 'FR' }).first().click();
        await expect(buyer).toHaveURL(/\/fr\/$/);
        await shot('22-public-home-fr', buyer);
        await buyer.goto('/en/');
    });
    await step('public-buy', async () => {
        await buyer.goto('/en/shop/leaf-sticker-pack');
        await buyer.getByRole('button', { name: 'Add to basket' }).click();
        await expect(t(buyer, 'cart-added')).toBeVisible();
        await t(buyer, 'see-cart').click();
        await expect(t(buyer, 'cart-line')).toHaveCount(1);
        await expect(t(buyer, 'cart-units')).toBeVisible();
        await t(buyer, 'cart-country').selectOption('DE');
        await expect(t(buyer, 'summary-shipping')).toContainText('9.00');
        await t(buyer, 'cart-country').selectOption('FR');
        await expect(t(buyer, 'missing-for-free')).toBeVisible();
        await buyer.getByRole('button', { name: 'One more' }).click();
        await shot('23-public-cart', buyer);
        await t(buyer, 'checkout').click();
        await expect(t(buyer, 'checkout-form')).toBeVisible();
        await expect(t(buyer, 'checkout-summary-toggle')).toBeAttached();
        await t(buyer, 'checkout-pay').click({ force: true }).catch(() => {});
        await shot('24-public-checkout-empty', buyer);
        await buyer.getByLabel('Email', { exact: true }).fill('camille@example.test');
        await buyer.getByLabel('Full name').fill('Camille Martin');
        await buyer.getByLabel('Address', { exact: true }).fill('12 rue des Mousses');
        await buyer.getByLabel('Postal code').fill('69001');
        await buyer.getByLabel('City').fill('Lyon');
        await buyer.getByRole('checkbox').check();
        await clearMails();
        await t(buyer, 'checkout-pay').click();
        await buyer.waitForURL(/\/_fake\/sumup\//);
        await shot('25-fake-payment', buyer);
        await buyer.getByTestId('fake-sumup-pay').click();
        await expect(t(buyer, 'order-status')).toHaveAttribute('data-state', 'paid');
        await expect(t(buyer, 'order-reference')).toBeVisible();
        await shot('26-order-paid', buyer);
        await expect.poll(async () => (await mails()).length).toBe(2);
    });
    await step('public-pages', async () => {
        for (const [url, assertion] of [
            ['/en/category/stickers', (p) => expect(t(p, 'product-card').first()).toBeVisible()],
            ['/en/collection/forest-critters', (p) => expect(p.locator('[data-filters]')).toBeVisible()],
            ['/en/conventions', (p) => expect(t(p, 'convention-ticket').first()).toBeVisible()],
            ['/en/about', (p) => expect(p.locator('[data-paragraphs]')).toBeVisible()],
            ['/en/legal/privacy-policy', (p) => expect(t(p, 'legal-page')).toBeVisible()],
            ['/en/nowhere', (p) => expect(p.getByRole('heading', { name: 'Page not found' })).toBeVisible()],
        ]) {
            await buyer.goto(url);
            await assertion(buyer);
            await shot(`27-public${url.replaceAll('/', '-')}`, buyer);
        }
    });
    await step('public-contact', async () => {
        await clearMails();
        await buyer.goto('/en/contact');
        await expect(t(buyer, 'contact-links')).toBeVisible();
        await buyer.getByLabel('Your name').fill('Alix Dupont');
        await buyer.getByLabel('Your email').fill('alix@example.test');
        await buyer.getByLabel('Your message').fill('Do you make A5 cards?');
        await t(buyer, 'contact-send').click();
        await expect(t(buyer, 'contact-sent')).toBeVisible();
        await shot('28-contact-sent', buyer);
        await expect.poll(async () => (await mails()).length).toBe(1);
    });
    await step('admin-order-ship', async () => {
        await clearMails();
        await page.goto('/admin/orders');
        await t(page, 'order-row').first().getByRole('link').first().click();
        for (const id of ['order-status', 'order-actions', 'order-address', 'order-contact', 'order-lines', 'order-history', 'order-status-link', 'order-copy-address', 'order-cancel']) await expect(t(page, id)).toBeVisible();
        await shot('29-admin-order');
        await t(page, 'order-ship').click();
        await expect(t(page, 'order-ship-form')).toBeVisible();
        await page.waitForTimeout(500);
        await shot('30-ship-dialog');
        await t(page, 'order-ship-tracking').fill('LA123456789FR');
        await t(page, 'order-ship-submit').click();
        await expect(t(page, 'order-status')).toContainText('Shipped');
        await expect.poll(async () => (await mails()).length).toBe(1);
    });
    await step('admin-orders-bulk', async () => {
        await page.goto('/admin/orders');
        await t(page, 'order-tab-shipped').click();
        await t(page, 'select-all').check();
        await expect(t(page, 'selection-bar')).toBeVisible();
        await page.keyboard.press('Escape');
    });
    await step('outside', async () => {
        for (const url of ['/robots.txt', '/sitemap.xml']) expect((await guest.request.get(url)).status()).toBe(200);
        expect((await (await guest.request.get('/sitemap.xml')).text())).toContain('/en/shop/moss-print');
        expect((await guest.request.get('/integrations/orders')).status()).toBe(401);
        expect((await guest.request.get('/integrations/orders', { headers: { Authorization: 'Bearer test-mossytrunk-token-0123456789abcdef' } })).status()).toBe(200);
        expect((await guest.request.post('/webhooks/sumup', { data: {} })).status()).toBe(204);
    });
    await step('admin-sign-out', async () => {
        await page.goto('/admin/texts');
        await publish('Show the growing note');
        await expect(t(bar, 'publish-state')).toHaveAttribute('data-open', 'false');
        await page.getByRole('button', { name: 'Account mossyleaf.studio' }).click();
        await page.getByRole('menuitem', { name: 'Sign out' }).click();
        await page.waitForURL(/endsession|\/$/);
    });

    if (failed.length) throw new Error(`tour failed: ${failed.join(', ')}`);
};
