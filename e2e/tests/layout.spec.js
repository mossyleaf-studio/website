import { expect, test } from './support/test.js';
import { EDITOR_STATE, PNG, signIn } from './support/session.js';
import { expectCleanLayout, expectCleanWidths } from './support/layout.js';
import { fillCart, placePaidOrder } from './support/orders.js';
import { measureLayout } from './support/measure.js';
import { addWorstCase, LONG_NAME, removeWorstCase } from './support/worstCase.js';

const PAGES = ['/', '/beta/note/', '/beta/fr/', '/beta/en/about', '/beta/fr/contact', '/beta/fr/category/prints', '/beta/fr/shop', '/beta/fr/shop/moss-print', '/beta/fr/conventions', '/beta/fr/legal/terms', '/beta/fr/cart', '/admin/orders', '/admin/products', '/admin/texts', '/admin/links', '/admin/images', '/admin/conventions', '/admin/legal', '/admin/settings', '/admin/changelog'];

for (const path of PAGES) {
    test(`nothing is cut off on ${path}`, async ({ page }) => {
        if (path !== '/') await signIn(page);
        await expectCleanLayout(page, path);
    });
}

test.describe('with the longest names', () => {
    const PLACES = { home: '/beta/en/', shop: '/beta/fr/shop', note: '/beta/note/', category: '/beta/en/category/prints', conventions: '/beta/en/conventions', cart: '/beta/en/cart', checkout: '/beta/en/checkout', orders: '/admin/orders', products: '/admin/products', links: '/admin/links', 'admin conventions': '/admin/conventions', texts: '/admin/texts' };
    let worst;

    test.beforeAll(async ({ browser }) => {
        const editor = await browser.newContext({ storageState: EDITOR_STATE });
        worst = await addWorstCase(editor.request);
        await editor.close();
    });

    test.afterAll(async ({ browser }) => {
        const editor = await browser.newContext({ storageState: EDITOR_STATE });
        await removeWorstCase(editor.request, worst.created, worst.renamed);
        await editor.close();
    });

    test.beforeEach(({ page }) => signIn(page));

    const pathOf = (name) => worst.paths[name] ?? PLACES[name];

    for (const name of ['home', 'note', 'shop', 'category', 'product', 'conventions', 'cart', 'checkout', 'customer order', 'orders', 'order', 'products', 'admin product', 'links', 'admin conventions']) {
        test(`nothing is cut off on the ${name} page`, async ({ page }) => {
            await fillCart(page, [{ sku: worst.sku, quantity: 1 }]);
            await expectCleanLayout(page, pathOf(name));
        });
    }

    for (const [name, height] of [['orders', 49], ['products', 57]]) {
        test(`each of the ${name} takes one line at 1024 px, in both languages`, async ({ page }) => {
            await page.setViewportSize({ width: 1024, height: 800 });
            for (const language of ['en', 'fr']) {
                await page.goto(pathOf(name));
                await page.context().addCookies([{ name: 'locale', value: language, url: page.url() }]);
                await page.reload();
                const scroller = page.locator('.data-table__scroll');
                await expect(scroller.locator('tbody tr').first()).toBeVisible();
                const measured = await scroller.evaluate((element) => ({
                    sideways: element.scrollWidth - element.clientWidth,
                    heights: [...new Set([...element.querySelectorAll('tbody tr')].map((line) => Math.round(line.getBoundingClientRect().height)))],
                }));
                expect(measured.sideways).toBeLessThanOrEqual(0);
                expect(measured.heights).toHaveLength(1);
                expect(measured.heights[0]).toBeLessThanOrEqual(height);
                const overlaps = await page.locator('.list-toolbar').evaluate((toolbar) => {
                    const boxes = [...toolbar.querySelectorAll('input, button, [data-test="list-count"]')].map((element) => element.getBoundingClientRect());
                    return boxes.flatMap((box, index) => boxes.slice(index + 1).filter((other) => box.left < other.right - 1 && other.left < box.right - 1 && box.top < other.bottom - 1 && other.top < box.bottom - 1)).length;
                });
                expect(overlaps).toBe(0);
            }
        });
    }

    for (const [name, block] of [['order', 'order-page'], ['admin product', 'product-page']]) {
        test(`the ${name} page keeps its side column from 1024 px, in both languages`, async ({ page }) => {
            const [main, side] = [page.locator(`.${block}__main`), page.locator(`.${block}__side`)];
            const texts = side.locator('dt:not([data-test="product-variant"] dt), .product-page__name, .product-page__state');
            const linesOf = (elements) => elements.map((element) => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)));
            await page.goto(pathOf(name));
            for (const language of ['en', 'fr']) {
                await page.context().addCookies([{ name: 'locale', value: language, url: page.url() }]);
                await page.reload();
                for (const width of [1023, 1024, 1280, 1440]) {
                    await page.setViewportSize({ width, height: 900 });
                    await expect(side).toBeVisible();
                    const [left, right] = [await main.boundingBox(), await side.boundingBox()];
                    if (width < 1024) {
                        expect(right.y).toBeGreaterThanOrEqual(left.y + left.height);
                        expect(right.width).toBeCloseTo(left.width, 0);
                        continue;
                    }
                    await expect(async () => expect((await side.boundingBox()).x).toBeGreaterThan((await main.boundingBox()).x + (await main.boundingBox()).width)).toPass();
                    if (name === 'order') expect(await page.locator('h1').evaluateAll(linesOf)).toEqual([1]);
                }
                await expect(page.getByTestId('publish-readiness')).toBeVisible();
                expect(await texts.evaluateAll((elements) => elements.filter((element) => element.getBoundingClientRect().height > 2.5 * parseFloat(getComputedStyle(element).lineHeight)).map((element) => element.textContent))).toEqual([]);
            }
        });
    }

    const STARTS = {
        orders: ['[data-test="order-row"]', 2], products: ['[data-test="product-row"]', 2], links: ['[data-test="link-row"]', 2],
        'admin conventions': ['[data-test="convention-row"]', 2], texts: ['main input:not([type="file"])', 1], images: ['[data-test="artwork-card"]', 2], legal: ['main textarea, main [contenteditable]', 1],
        settings: ['main input', 1], changelog: ['main [data-test="release"] li', 1], order: ['[data-test="order-line"]', 1], 'admin product': ['[data-test="product-form"] input', 1],
    };
    const ADMIN = { images: '/admin/images', legal: '/admin/legal', settings: '/admin/settings', changelog: '/admin/changelog' };

    const PREPARED = {
        orders: (page) => placePaidOrder(page, [{ sku: 'STK-002', quantity: 1 }]),
        images: async (page) => {
            await page.goto(ADMIN.images);
            await page.locator('input[type="file"]').setInputFiles([PNG, PNG]);
            await expect(page.getByTestId('artwork-card')).toHaveCount(2);
        },
        'admin product': async (page) => {
            await page.goto(pathOf('admin product'));
            await page.getByTestId('photo-upload').setInputFiles(PNG);
            await expect(page.getByTestId('photo-card')).toHaveCount(1);
        },
    };

    for (const [name, [start, count]] of Object.entries(STARTS)) {
        test(`the ${name} page shows its title and first content without scrolling, in both languages`, async ({ page }) => {
            await PREPARED[name]?.(page);
            await page.goto(ADMIN[name] ?? pathOf(name));
            for (const language of ['en', 'fr']) {
                await page.context().addCookies([{ name: 'locale', value: language, url: page.url() }]);
                await page.reload();
                await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
                const items = page.locator(start).filter({ visible: true });
                for (let index = 0; index < count; index += 1) await expect(items.nth(index)).toBeInViewport();
                const lines = await page.locator('.page-header__subtitle').evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight))));
                expect(lines.filter((line) => line > 1)).toEqual([]);
            }
            if (name === 'images') {
                for (const { id } of await (await page.request.get('/api/admin/artworks')).json()) await page.request.delete(`/api/admin/artworks/${id}`);
            }
        });
    }

    const DIALOGS = {
        'category names': ['products', (page) => page.getByTestId('category-names-open')],
        collections: ['products', (page) => page.getByTestId('collections-open')],
        link: ['links', (page) => page.getByTestId('link-row').filter({ hasText: LONG_NAME }).getByRole('button', { name: 'Edit' })],
        'link deletion': ['links', (page) => ({ click: () => openDeletion(page, page.getByTestId('link-row').filter({ hasText: LONG_NAME })) })],
        convention: ['admin conventions', (page) => page.getByRole('button', { name: `Edit ${LONG_NAME}` })],
        'convention deletion': ['admin conventions', (page) => ({ click: () => openDeletion(page, page.getByTestId('convention-row').filter({ hasText: LONG_NAME })) })],
        shipment: ['order', (page) => page.getByTestId('order-ship')],
        'order cancellation': ['order', (page) => page.getByTestId('order-cancel').getByRole('button')],
        'publication details': ['texts', (page) => ({ click: () => openPublicationDetails(page) })],
        publication: ['texts', (page) => page.getByTestId('show-note').or(page.getByTestId('publish-action')).last()],
        'discard question': ['links', (page) => ({ click: () => openDiscardQuestion(page) })],
    };

    for (const [name, [place, opener]] of Object.entries(DIALOGS)) {
        test(`nothing is cut off in the ${name} dialog`, async ({ page }) => {
            await page.goto(pathOf(place));
            await opener(page).click();
            await expect(page.getByRole('dialog').or(page.getByRole('alertdialog'))).toBeVisible();
            await expectCleanWidths(page, pathOf(place));
        });
    }
});

async function openDeletion(page, row) {
    await row.getByRole('button', { name: /^Actions: / }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
}

async function openDiscardQuestion(page) {
    await page.getByRole('button', { name: 'Add a link' }).click();
    await page.getByTestId('link-editor').locator('input[name="url"]').fill('https://example.org');
    await page.keyboard.press('Escape');
}

async function openPublicationDetails(page) {
    const bar = page.getByTestId('publish-bar');
    await expect(bar.getByTestId('publish-action')).toBeVisible();
    const menu = bar.getByTestId('publish-menu');
    if (await menu.isVisible()) await menu.click();
    await page.getByTestId('publish-details-open').click();
}

test('a long cancelled order with a huge amount and the longest address stays readable, after a load that failed', async ({ page }) => {
    await signIn(page);
    await placePaidOrder(page, [{ sku: 'STK-002', quantity: 1 }]);
    const [order] = await (await page.request.get('/api/admin/orders')).json();
    const email = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.com`;
    const long = 'Anticonstitutionnellement '.repeat(5).slice(0, 120);
    const lines = Array.from({ length: 24 }, (_, index) => ({ ...order.lines[0], sku: `SKU-${index}`, name: long, quantity: 999, unitPrice: 1234567, lineTotal: 1233332433 }));
    const worst = { ...order, status: 'cancelled', cancelledAt: order.placedAt, test: false, hasCheckout: false, email, name: long, line1: long, line2: long, city: long, lines, goods: 29599978392, total: 29599978392 };
    let answers = false;
    await page.route('**/api/admin/orders', (route) => (answers ? route.fulfill({ json: [worst] }) : route.fulfill({ status: 500, json: {} })));

    await page.addInitScript(() => document.addEventListener('readystatechange', () => document.getElementById('app-preload')?.remove(), { once: true }));

    await page.goto(`/admin/orders/${order.id}`);
    await expect(page.getByTestId('order-failed')).toBeVisible();
    const again = page.getByRole('button', { name: 'Try again' });
    const failedAgain = page.waitForResponse((response) => response.url().endsWith('/api/admin/orders'));
    await again.press('Enter');
    await failedAgain;
    await expect(again).not.toHaveAttribute('aria-busy');
    await expect(again).toBeFocused();
    answers = true;
    await again.press('Enter');

    await expect(page.getByTestId('order-line')).toHaveCount(20);
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByTestId('order-line')).toHaveCount(4);
    await expect(page.locator('.page-header__actions')).toHaveCount(0);
    for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        await expect.poll(() => page.evaluate(measureLayout)).toEqual([]);
        const wrapped = await page.locator('[data-test="order-total"], [data-test="order-line"] .data-table__cell--number').evaluateAll((amounts) => amounts.filter((amount) => {
            const range = document.createRange();
            range.selectNodeContents(amount);
            return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size > 1;
        }).length);
        expect(wrapped).toBe(0);
        await page.screenshot({ path: `test-results/long-order-${width}.png`, fullPage: true });
    }
});

test('nothing is cut off on the products page with a selection', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/products');
    await page.getByTestId('select-all').click();
    await expect(page.getByTestId('selection-bar')).toHaveCSS('opacity', '1');
    await expectCleanWidths(page, '/admin/products');
});

test('nothing is cut off in the publication menu on a phone', async ({ page }) => {
    await signIn(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin/orders');
    await page.getByTestId('publish-menu').click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect.poll(() => page.evaluate(measureLayout)).toEqual([]);
});

test('nothing is cut off in the account menu', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/orders');
    await page.getByRole('button', { name: 'Account mossyleaf.studio' }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expectCleanWidths(page, '/admin/orders');
});
