import { expect, test } from './support/test.js';
import { measureLayout } from './support/measure.js';
import { signIn } from './support/session.js';

const ZONES = { france: { price: 450, freeFrom: 4000, enabled: true }, eu: { price: 900, freeFrom: null, enabled: true }, world: { price: 1500, freeFrom: null, enabled: true } };
const PHONE = { width: 390, height: 844 };

async function setZones(request, enabled) {
    for (const [code, body] of Object.entries(ZONES)) {
        const response = await request.put(`/api/admin/shipping-zones/${code}`, { data: { ...body, enabled } });
        expect(response.ok(), `zone ${code}`).toBe(true);
    }
}

test.afterEach(async ({ page }) => {
    await setZones(page.request, true);
});

test.beforeEach(async ({ page }) => {
    await signIn(page);
});

test('the sidebar shows the two groups and marks the current section, also on a detail page', async ({ page }) => {
    const menu = page.getByRole('navigation', { name: 'Admin sections' });
    await page.goto('/admin/texts');
    await expect(menu.getByText('Shop', { exact: true })).toBeVisible();
    await expect(menu.getByText('Site', { exact: true })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Texts' })).toHaveClass(/router-link-active/);
    await expect(menu.getByRole('link', { name: 'Orders' })).not.toHaveClass(/router-link-active/);

    await page.goto('/admin/products');
    await page.getByTestId('product-row').first().getByRole('button', { name: /^Actions/ }).click();
    await page.getByTestId('product-edit').click();
    await expect(page.getByTestId('product-editor')).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Products' })).toHaveClass(/router-link-active/);
    await expect(menu.getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page');
});

test('on a phone the strip is the first line and its menu leads to the list, then to the page', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await setZones(page.request, false);
    await page.goto('/admin/texts');

    const bar = page.getByTestId('publish-bar');
    expect((await bar.boundingBox()).y).toBe(0);
    await expect(bar.getByTestId('publish-action')).toBeInViewport();
    await expect(page.getByTestId('publish-readiness')).toHaveCount(0);
    await expect(bar.getByTestId('publish-state')).toContainText('The shop is closed. 1 item blocks opening.');

    const menu = bar.getByRole('button', { name: 'More publication actions' });
    await menu.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'What waits?' }).press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByTestId('readiness-shipping')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(menu).toBeFocused();

    await bar.getByTestId('publish-action').click({ force: true });
    await expect(dialog.getByRole('heading', { name: 'Before the shop can open' })).toBeFocused();
    await dialog.getByRole('link', { name: 'Turn a zone on' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(page.getByRole('main')).toBeFocused();
});

test('the strip stays above the sidebar and the title, also once scrolled', async ({ page }) => {
    const bar = page.getByTestId('publish-bar');
    for (const path of ['/admin/products', '/admin/texts', '/admin/nowhere']) {
        await page.goto(path);
        await expect(bar.getByTestId('publish-state')).toBeVisible();
        expect(await bar.boundingBox()).toEqual({ x: 0, y: 0, width: page.viewportSize().width, height: 48 });
    }
    await page.goto('/admin/texts');
    await expect(page.getByTestId('section-identity')).toBeVisible();
    await page.mouse.wheel(0, 2000);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect((await bar.boundingBox()).y).toBe(0);
    await expect(page.getByRole('button', { name: 'Account mossyleaf.studio' })).toBeInViewport({ ratio: 1 });
});

test('a sidebar entry reached with Tab is fully in view, with its focus ring inside it', async ({ page }) => {
    for (const viewport of [PHONE, { width: 1440, height: 900 }]) {
        await page.setViewportSize(viewport);
        await page.goto('/admin/orders');
        const menu = page.getByRole('navigation', { name: 'Admin sections' });
        const links = menu.getByRole('link');
        await links.first().focus();
        for (const link of (await links.all()).slice(1)) {
            await page.keyboard.press('Tab');
            await expect(link).toBeFocused();
            await expect(link).toHaveCSS('outline-offset', '-2px');
            const [outer, inner] = [await menu.boundingBox(), await link.boundingBox()];
            expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
            expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
        }
    }
});

test('a Publish refused by a new blocker shows the list', async ({ page }) => {
    await page.goto('/admin/texts');
    const action = page.getByTestId('publish-bar').getByTestId('publish-action');
    await expect(action).toBeEnabled();
    await setZones(page.request, false);
    await action.click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Publish' }).click();
    await expect(page.getByRole('heading', { name: 'Before the shop can open' })).toBeFocused();
});

test('the account menu works with the keyboard alone and gives the focus back', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/orders');
    const account = page.getByRole('button', { name: 'Account mossyleaf.studio' });
    for (const key of ['Enter', 'Space', 'ArrowDown', 'ArrowUp']) {
        await account.focus();
        await page.keyboard.press(key);
        await expect(page.getByRole('menu')).toBeVisible();
        await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeChecked();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toHaveCount(0);
        await expect(account).toBeFocused();
    }
    await page.keyboard.press('Enter');
    await page.getByRole('menuitemradio', { name: 'English' }).press('Enter');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(account).toBeFocused();
});

test('What\'s new opens from the account menu with the keyboard and takes the focus', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/orders');
    await page.getByRole('button', { name: 'Account mossyleaf.studio' }).press('Enter');
    await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeFocused();
    const item = page.getByRole('menuitem', { name: "What's new" });
    for (let step = 0; step < 3 && !(await item.evaluate((element) => element === document.activeElement)); step += 1) await page.keyboard.press('ArrowDown');
    await item.press('Enter');

    await expect(page).toHaveURL(/\/admin\/changelog$/);
    await expect(page.getByRole('main')).toBeFocused();
    await expect(page.getByRole('navigation').locator('[aria-current="page"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /v2030\.01\.15\.0900.*15 Jan 2030/ })).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('button', { name: /v2030\.01\.08\.1000/ })).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('button', { name: /^Chores/ })).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('Ship the order check')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pull request #12' })).toHaveAttribute('href', 'https://github.com/mossyleaf-studio/website/pull/12');
});

test('on a phone the current section is in view and the page does not scroll sideways', async ({ page }) => {
    await signIn(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin/legal');
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Legal pages' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: 'Public site' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test.describe('in French on a small desktop', () => {
    test.use({ locale: 'fr-FR', viewport: { width: 1024, height: 800 } });

    test('the longest line and every action of the strip fit on the strip', async ({ page }) => {
        let linkId;
        try {
            await page.request.post('/api/admin/publication', { data: { page: 'full' } });
            const created = await page.request.post('/api/admin/links', { data: { title: 'Waiting link', description: 'To publish', url: 'https://example.com/waiting', tape: 'leaf' } });
            linkId = (await created.json()).id;
            await page.goto('/admin/texts');

            const bar = page.getByTestId('publish-bar');
            await expect(bar.getByTestId('publish-state')).toHaveText('La boutique est ouverte. Vos modifications attendent dans le brouillon.');
            await expect(bar.getByTestId('show-note')).toBeInViewport({ ratio: 1 });
            await expect(bar.getByTestId('publish-action')).toBeInViewport({ ratio: 1 });
            expect(await bar.locator('section').evaluate((row) => row.scrollWidth - row.clientWidth)).toBe(0);
        } finally {
            if (linkId) await page.request.delete(`/api/admin/links/${linkId}`);
            await page.request.post('/api/admin/publication', { data: { page: 'note' } });
        }
    });
});

async function expectStripReadable(page) {
    const bar = page.getByTestId('publish-bar');
    const [outer, state] = [await bar.boundingBox(), await bar.locator('.publish__state').boundingBox()];
    expect(outer.height).toBe(48);
    expect(state.y).toBeGreaterThanOrEqual(outer.y);
    expect(state.y + state.height).toBeLessThanOrEqual(outer.y + outer.height);
    const faults = await page.evaluate(measureLayout);
    expect(faults.filter((fault) => /publish|button|wide/.test(`${fault.kind} ${fault.element} ${fault.detail}`))).toEqual([]);
}

for (const [locale, failure, retry] of [
    ['en-GB', 'The publication could not be loaded.', 'Try again'],
    ['fr-FR', 'La publication n’a pas pu être chargée.', 'Réessayer'],
]) {
    test.describe(`at 320px in ${locale}`, () => {
        test.use({ locale, viewport: { width: 320, height: 640 } });

        test('the load error and Try again both fit on the strip', async ({ page }) => {
            let down = true;
            await page.route('**/api/admin/{publication,shop/readiness}', (route) => (down ? route.fulfill({ status: 500, json: {} }) : route.continue()));
            await page.addInitScript(() => document.addEventListener('readystatechange', () => document.getElementById('app-preload')?.remove()));
            await page.goto('/admin/texts');

            const bar = page.getByTestId('publish-bar');
            await expect(bar.getByRole('alert')).toContainText(failure);
            await expect(bar.getByRole('button', { name: retry })).toBeInViewport({ ratio: 1 });
            await expectStripReadable(page);
            down = false;
            await bar.getByRole('button', { name: retry }).press('Enter');
            await expect(bar.getByTestId('publish-action')).toBeEnabled();
            await expect(page.locator('#main')).toBeFocused();
        });

        test('every short state fits on the strip', async ({ page }) => {
            const bar = page.getByTestId('publish-bar');
            const readable = async () => {
                await page.goto('/admin/texts');
                await expect(bar.getByTestId('publish-state')).toBeVisible();
                await expectStripReadable(page);
            };
            let linkId;
            try {
                await readable();
                await page.request.post('/api/admin/publication', { data: { page: 'full' } });
                await readable();
                const created = await page.request.post('/api/admin/links', { data: { title: 'Waiting link', description: 'To publish', url: 'https://example.com/waiting', tape: 'leaf' } });
                linkId = (await created.json()).id;
                await readable();
            } finally {
                if (linkId) await page.request.delete(`/api/admin/links/${linkId}`);
                await page.request.post('/api/admin/publication', { data: { page: 'note' } });
            }
        });
    });
}
