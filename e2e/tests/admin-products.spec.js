import { expect, test } from './support/test.js';
import { hold } from './support/hold.js';
import { addProducts, removeAddedProducts } from './support/orders.js';
import { editorOf } from './support/rich.js';
import { PNG, signIn, unique } from './support/session.js';

test.beforeEach(async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/products');
});

const row = (page, reference) => page.locator(`[data-test="product-row"][data-reference="${reference}"]`);

test('a hidden product gets a photo and its texts, then goes live', async ({ page }) => {
    const english = unique('Dew card');
    const french = unique('Carte rosée');
    const { id } = (await (await page.request.get('/api/admin/products')).json()).find((product) => product.reference === 'CRD-002');
    try {
        await expect(row(page, 'CRD-002').getByTestId('product-visibility')).not.toBeChecked();
        await row(page, 'CRD-002').getByRole('button', { name: /^Actions: / }).click();
        await page.getByTestId('product-edit').click();
        await expect(page.getByTestId('product-editor')).toBeVisible();
        await expect(page.getByTestId('product-preview')).toHaveAttribute('href', /^\/beta\/en\/shop\/[a-z0-9-]+$/);
        const preview = await page.request.get(await page.getByTestId('product-preview').getAttribute('href'));
        expect(preview.ok()).toBeTruthy();
        await expect(page.getByTestId('photo-card')).toHaveCount(0);

        await page.getByTestId('photo-upload').setInputFiles(PNG);
        await expect(page.getByTestId('photo-card')).toHaveCount(1);
        await expect(page.getByTestId('photo-cover')).toBeVisible();

        const form = page.getByTestId('product-form');
        await form.locator('input[name="title"]').fill(english);
        await form.locator('input[name="titleFr"]').fill(french);
        await editorOf(form, 'description').fill('A greeting card with a dewdrop.');
        await editorOf(form, 'descriptionFr').fill('Une carte de voeux avec une goutte de rosée.');
        await form.locator('textarea[name="facts"]').fill('Size: A6\nMatte');
        await page.getByTestId('product-save').click();
        await expect(form.getByText(/Line 2, .Matte./)).toBeVisible();
        await expect(form.locator('input[name="title"]')).toHaveValue(english);
        await expect(form.locator('textarea[name="facts"]')).toHaveValue('Size: A6\nMatte');
        await form.locator('textarea[name="facts"]').fill('Size: A6\nFinish: matte');
        await form.locator('textarea[name="factsFr"]').fill('Taille : A6\nFinition : mate');
        await Promise.all([page.waitForResponse((response) => response.url().includes('/api/admin/products/') && response.request().method() === 'PUT' && response.ok()), page.getByTestId('product-save').click()]);
        await expect(page.getByTestId('product-save')).toBeDisabled();

        await page.getByTestId('product-visibility').click();
        await expect(page.getByTestId('product-visibility')).toBeChecked();

        await page.reload();
        await expect(form.locator('input[name="title"]')).toHaveValue(english);
        await expect(form.locator('input[name="titleFr"]')).toHaveValue(french);
        await expect(form.locator('textarea[name="facts"]')).toHaveValue('Size: A6\nFinish: matte');
        await expect(page.getByTestId('photo-card')).toHaveCount(1);
        await expect(page.getByTestId('product-visibility')).toBeChecked();

        await page.goto('/admin/products');
        await expect(row(page, 'CRD-002').getByTestId('product-visibility')).toBeChecked();
        await expect(row(page, 'CRD-002').getByTestId('product-chip')).toHaveCount(0);
    } finally {
        await page.request.delete(`/api/admin/products/${id}/visibility`);
    }
});

test('text typed while a product is saved stays in the form and unsaved', async ({ page }) => {
    await addProducts(page.request, 1);
    try {
        const { id } = (await (await page.request.get('/api/admin/products')).json()).find((product) => product.reference.startsWith('FAKE-PAGE-'));
        const url = `/api/admin/products/${id}`;
        await page.goto(`/admin/products/${id}`);
        const form = page.getByTestId('product-form');
        const english = form.locator('input[name="title"]');
        const french = form.locator('input[name="titleFr"]');
        const description = editorOf(form, 'description');
        const save = page.getByTestId('product-save');
        await english.fill('Sent');
        await french.fill('Envoyé ');
        await description.fill('Sent text');
        const release = await hold(page, url);
        await save.click();
        await english.fill('Sent title and more');
        await page.getByTestId('product-pick').click();
        await expect(page.getByTestId('product-pick')).toBeChecked();
        await description.press('End');
        await page.keyboard.type(' and more');
        release();
        await expect(save).not.toHaveAttribute('aria-busy');
        await page.keyboard.type('!');
        await expect(english).toHaveValue('Sent title and more');
        await expect(french).toHaveValue('Envoyé');
        await expect(description).toHaveText('Sent text and more!');
        await expect(save).toBeEnabled();

        await Promise.all([page.waitForResponse((response) => response.url().endsWith(url) && response.ok()), save.click()]);
        await expect(save).toBeDisabled();

        await english.fill('Changed');
        const releaseAgain = await hold(page, url);
        await save.click();
        await english.fill('Sent title and more');
        releaseAgain();
        await expect(save).not.toHaveAttribute('aria-busy');
        await expect(english).toHaveValue('Sent title and more');
        await expect(save).toBeEnabled();
    } finally {
        await removeAddedProducts(page.request);
    }
});

test('photos are reordered by dragging or with the arrows, and deleted down to none', async ({ page }) => {
    const cards = page.getByTestId('photo-card');
    const image = (index) => cards.nth(index).locator('img');
    const saved = (method, path) => page.waitForResponse((response) => path.test(response.url()) && response.request().method() === method && response.ok());
    const orderSaved = () => saved('PUT', /\/photos\/order$/);
    const reloadsAs = async (sources) => {
        await page.reload();
        await expect(cards).toHaveCount(sources.length);
        for (const [index, source] of sources.entries()) {
            await expect(image(index)).toHaveAttribute('src', source);
        }
        await expect(page.getByTestId('photo-cover')).toHaveCount(1);
        await expect(cards.nth(0).getByTestId('photo-cover')).toBeVisible();
    };

    await addProducts(page.request, 1);
    try {
        const { id } = (await (await page.request.get('/api/admin/products')).json()).find((product) => product.reference.startsWith('FAKE-PAGE-'));
        await page.goto(`/admin/products/${id}`);
        for (const count of [1, 2]) {
            await page.getByTestId('photo-upload').setInputFiles(PNG);
            await expect(cards).toHaveCount(count);
        }
        const first = await image(0).getAttribute('src');
        const second = await image(1).getAttribute('src');
        expect(second).not.toBe(first);

        let answer = orderSaved();
        await cards.nth(1).locator('.product-photos__grip').dragTo(cards.nth(0));
        await answer;
        await reloadsAs([second, first]);

        answer = orderSaved();
        await page.getByRole('button', { name: 'Move photo 2 up' }).click();
        await answer;
        await expect(page.getByRole('button', { name: 'Move photo 1 down' })).toBeFocused();
        await reloadsAs([first, second]);

        answer = orderSaved();
        await page.getByRole('button', { name: 'Move photo 1 down' }).click();
        await answer;
        await expect(page.getByRole('button', { name: 'Move photo 2 up' })).toBeFocused();
        await reloadsAs([second, first]);

        await page.route(/\/photos\/order$/, (route) => route.abort());
        const refused = page.waitForEvent('requestfailed');
        await page.getByRole('button', { name: 'Move photo 1 down' }).press('Enter');
        await refused;
        await expect(image(0)).toHaveAttribute('src', second);
        await expect(cards.nth(0).getByTestId('photo-cover')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Move photo 1 down' })).toBeFocused();
        await page.unroute(/\/photos\/order$/);

        for (const left of [1, 0]) {
            answer = saved('DELETE', /\/photos\/[^/]+$/);
            await page.getByRole('button', { name: 'Delete photo 1' }).click();
            await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
            await answer;
            await expect(cards).toHaveCount(left);
        }
        const empty = page.getByTestId('product-photos').getByText('No photo yet');
        await expect(empty).toBeVisible();
        await page.reload();
        await expect(empty).toBeVisible();
        await expect(cards).toHaveCount(0);
    } finally {
        await removeAddedProducts(page.request);
    }
});

test('moving a category in the dialog reorders the Categories menu of the preview', async ({ page }) => {
    const menu = async () => {
        await page.goto('/beta/en/');
        await page.locator('#shop header.site-header [data-menu="categories"]').click();
        return page.locator('#shop header.site-header [data-categories] a').allTextContents();
    };
    const move = async (direction, index) => {
        await page.goto('/admin/products');
        await page.getByTestId('category-names-open').click();
        await Promise.all([
            page.waitForResponse((response) => response.url().endsWith('/api/admin/categories/order') && response.ok()),
            page.getByTestId(`category-move-${direction}`).nth(index).click(),
        ]);
    };
    const before = await menu();
    expect(before).toEqual(['The whole shop', 'Prints', 'Stickers and tape', 'Paper goods']);
    await move('up', 1);
    try {
        await expect(page.getByTestId('category-move-down').nth(0)).toBeFocused();
        expect(await menu()).toEqual(['The whole shop', 'Stickers and tape', 'Prints', 'Paper goods']);
        await page.goto('/beta/en/shop');
        await expect(page.locator('#shop [data-filters] nav a[data-filter]').nth(1)).toHaveText('Stickers and tape');
    } finally {
        await move('down', 0);
    }
    expect(await menu()).toEqual(before);
});

test('a failed load says so and retries instead of claiming there is no product', async ({ page }) => {
    await page.goto('/admin/texts');
    await page.route('**/api/admin/products', (route) => route.fulfill({ status: 500, contentType: 'application/problem+json', body: '{}' }));
    await page.getByRole('link', { name: 'Products' }).click();
    await expect(page.getByTestId('products-failed')).toBeVisible();
    await expect(page.getByTestId('products-empty')).toHaveCount(0);

    await page.unroute('**/api/admin/products');
    await page.getByTestId('products-failed').getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByTestId('product-row').first()).toBeVisible();
});

test('a filter closed by clicking elsewhere with reduced motion leaves the focus on it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/admin/products');
    const filter = page.getByRole('combobox').first();
    await filter.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(filter).toBeFocused();
});

test('the handle moves a product with the arrow keys, keeps the focus and slides the rows, at once with reduced motion', async ({ page }) => {
    const references = () => page.getByTestId('product-row').evaluateAll((items) => items.map((item) => item.dataset.reference));
    const resetSlides = () => page.evaluate(() => { window.slides = 0; });
    const saved = () => page.waitForResponse((response) => response.url().endsWith('/api/admin/products/order') && response.ok());
    await expect(page.getByTestId('product-row').first()).toBeVisible();
    const before = await references();
    const handle = row(page, before[0]).getByRole('button', { name: /^Move / });
    await page.evaluate(() => {
        window.slides = 0;
        window.ended = 0;
        window.cut = 0;
        const count = (name, key) => document.addEventListener(name, (event) => { if (event.propertyName === 'translate' && event.target.matches('tr')) window[key] += 1; });
        count('transitionrun', 'slides');
        count('transitionend', 'ended');
        count('transitioncancel', 'cut');
    });
    await handle.focus();
    let answer = saved();
    await page.keyboard.press('ArrowDown');
    await expect(row(page, before[0])).toBeVisible();
    expect((await references()).slice(0, 2)).toEqual([before[1], before[0]]);
    await expect(handle).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.slides)).toBe(2);
    await answer;
    await expect.poll(() => page.evaluate(() => window.ended + window.cut)).toBe(2);
    expect(await page.evaluate(() => window.cut)).toBe(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await resetSlides();
    answer = saved();
    await page.keyboard.press('ArrowUp');
    await answer;
    expect(await references()).toEqual(before);
    expect(await page.evaluate(() => window.slides)).toBe(0);
});
