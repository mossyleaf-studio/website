import { expect, test } from './support/test.js';
import { placePaidOrder } from './support/orders.js';
import { richOf } from './support/rich.js';
import { signIn } from './support/session.js';

test.beforeEach(({ page }) => signIn(page));

const question = (page) => page.getByRole('alertdialog', { name: 'Discard what you typed?' });

test('a dialog with typed text asks before closing, and closes at once without any', async ({ page }) => {
    await page.goto('/admin/links');
    const add = page.getByRole('button', { name: 'Add a link' });
    const form = page.getByTestId('link-editor');
    await add.click();
    await page.keyboard.press('Escape');
    await expect(form).toHaveCount(0);
    await expect(add).toBeFocused();

    await add.click();
    const address = form.locator('input[name="url"]');
    await address.fill('https://example.org');
    await page.mouse.click(5, 5);
    await expect(question(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(question(page)).toHaveCount(0);
    await expect(address).toHaveValue('https://example.org');

    await page.keyboard.press('Escape');
    await question(page).getByRole('button', { name: 'Discard the input' }).click();
    await expect(form).toHaveCount(0);
    await expect(add).toBeFocused();
});

const editors = {
    collection: ['/admin/products', 'collections-open', (page) => page.getByTestId('collection-settings').locator('input').first()],
    category: ['/admin/products', 'category-names-open', (page) => page.getByTestId('category-names').locator('input').first()],
    shipment: ['/admin/orders', 'order-ship', (page) => page.getByTestId('order-ship-tracking')],
};

for (const [name, [path, opener, fieldOf]] of Object.entries(editors)) {
    test(`the ${name} dialog asks before dropping typed text`, async ({ page }) => {
        const order = name === 'shipment' ? await placePaidOrder(page, [{ sku: 'STK-002', quantity: 1 }]) : null;
        await page.goto(path);
        if (order) await page.locator(`[data-test="order-row"][data-reference="${order.reference}"]`).getByRole('link').first().click();
        await page.getByTestId(opener).click();
        const field = fieldOf(page);
        const saved = await field.inputValue();
        await field.fill('Typed');
        await page.keyboard.press('Escape');
        await question(page).getByRole('button', { name: 'Discard the input' }).click();
        await expect(field).toHaveCount(0);
        await page.getByTestId(opener).click();
        await expect(field).toHaveValue(saved);
    });
}

test('a saved text loses its trailing space and can be left at once', async ({ page }) => {
    await page.goto('/admin/texts');
    const identity = page.getByTestId('section-identity');
    const introduction = identity.getByLabel('Introduction (English)');
    const kept = await introduction.inputValue();
    const save = () => Promise.all([page.waitForResponse((response) => response.url().endsWith('/api/admin/texts/identity') && response.ok()), identity.getByRole('button', { name: 'Save' }).click()]);
    await introduction.fill(`${kept} `);
    await save();
    await expect(introduction).toHaveValue(kept);
    await page.getByRole('link', { name: 'Links', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/links$/);
});

async function addConventionThatFails(page) {
    await page.route('**/api/admin/conventions', (route) => (route.request().method() === 'POST' ? route.fulfill({ status: 500, json: {} }) : route.continue()));
    await page.goto('/admin/conventions');
    await page.getByTestId('convention-add').click();
    const form = page.getByTestId('convention-editor');
    await form.locator('input[name="name"]').fill('Kept fair');
    await form.locator('input[name="place"]').fill('Lyon');
    await form.locator('input[name="startsOn"]').fill('2030-01-01');
    await form.locator('input[name="endsOn"]').fill('2030-01-02');
    await form.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('toast')).toBeVisible();
    return form;
}

test('Escape over a message closes the message and keeps the dialog and its text', async ({ page }) => {
    const form = await addConventionThatFails(page);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('toast')).toHaveCount(0);
    await expect(question(page)).toHaveCount(0);
    await expect(form.locator('input[name="name"]')).toHaveValue('Kept fair');
});

test('leaving a page form with unsaved text asks first', async ({ page }) => {
    await page.goto('/admin/settings');
    await page.locator('input[name="price"]').first().fill('123');
    const asked = [];
    page.once('dialog', (dialog) => { asked.push(dialog.message()); return dialog.dismiss(); });
    await page.getByRole('link', { name: 'Links', exact: true }).click();
    await expect.poll(() => asked).toEqual(['Leave without saving? Your changes will be lost.']);
    await expect(page).toHaveURL(/\/admin\/settings$/);

    const reloading = page.waitForEvent('dialog').then(async (dialog) => { await dialog.dismiss(); return dialog.type(); });
    await page.evaluate(() => { setTimeout(() => window.location.reload()); });
    expect(await reloading).toBe('beforeunload');
});

test('opening What\'s new with unsaved text asks first', async ({ page }) => {
    await page.goto('/admin/settings');
    const price = page.locator('input[name="price"]').first();
    await price.fill('123');
    const account = page.getByRole('button', { name: 'Account mossyleaf.studio' });
    const openIt = async () => {
        await account.click();
        await page.getByRole('menuitem', { name: "What's new" }).click();
    };

    const refused = page.waitForEvent('dialog').then((dialog) => dialog.dismiss());
    await openIt();
    await refused;
    await expect(account).toBeFocused();
    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(price).toHaveValue('123');

    page.once('dialog', (dialog) => dialog.accept());
    await openIt();
    await expect(page.getByRole('heading', { name: "What's new" })).toBeVisible();
});

test('a click on a message over a dialog leaves it open with what was typed', async ({ page }) => {
    const form = await addConventionThatFails(page);
    const toast = page.getByTestId('toast');
    await toast.click({ position: { x: 20, y: 10 } });
    await expect(question(page)).toHaveCount(0);
    await toast.locator('.toast__close').click();
    await expect(toast).toHaveCount(0);
    await expect(question(page)).toHaveCount(0);
    await expect(form.locator('input[name="name"]')).toHaveValue('Kept fair');
});

test('the browser back button asks before dropping unsaved text', async ({ page }) => {
    await page.goto('/admin/links');
    await page.getByRole('link', { name: 'Shipping', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/settings$/);
    const price = page.locator('input[name="price"]').first();
    await price.fill('123');

    page.once('dialog', (dialog) => dialog.dismiss());
    await page.evaluate(() => window.history.back());
    await expect(page).toHaveURL(/\/admin\/settings$/);
    await expect(price).toHaveValue('123');

    page.once('dialog', (dialog) => dialog.accept());
    await page.evaluate(() => window.history.back());
    await expect(page).toHaveURL(/\/admin\/links$/);
});

const stillness = {
    dialog: [1440, '/admin/links', (page) => page.getByRole('button', { name: 'Add a link' })],
    'large dialog on a phone': [390, '/admin/products', (page) => page.getByTestId('collections-open')],
    confirmation: [1440, '/admin/links', (page) => ({ click: async () => {
        await page.getByTestId('link-row').first().getByRole('button', { name: /^Actions: / }).click();
        await page.getByRole('menuitem', { name: 'Delete' }).click();
    } })],
};

for (const [name, [width, path, opener]] of Object.entries(stillness)) {
    test(`with reduced motion, a ${name} appears and goes without moving`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await page.evaluate(() => {
            window.places = new Set();
            const watch = () => {
                const panel = document.querySelector('.modal__panel');
                if (panel) window.places.add(JSON.stringify(panel.getBoundingClientRect()));
                requestAnimationFrame(watch);
            };
            watch();
        });
        await opener(page).click();
        await expect(page.locator('.modal__panel')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('.modal__panel')).toHaveCount(0);
        expect(await page.evaluate(() => window.places.size)).toBe(1);
    });
}

for (const [width, height] of [[390, 600], [1440, 500]]) {
    test(`Tab and Shift+Tab never hide the focused field of a long dialog at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto('/admin/conventions');
        await page.getByTestId('convention-add').click();
        await expect(page.getByTestId('convention-editor')).toBeVisible();
        const hidden = () => page.evaluate(() => {
            const focused = document.activeElement;
            const body = focused.closest('.modal__body');
            if (!body || focused.closest('.form-actions')) return null;
            const box = focused.getBoundingClientRect();
            const top = document.querySelector('.modal__header').getBoundingClientRect().bottom;
            const bottom = body.querySelector('.form-actions').getBoundingClientRect().top;
            const shown = Math.min(box.bottom, bottom) - Math.max(box.top, top);
            return shown >= Math.min(box.height, bottom - top) - 1 ? null : `${focused.getAttribute('name') ?? focused.textContent}`;
        });
        for (const key of ['Tab', 'Shift+Tab']) {
            for (let step = 0; step < 45; step += 1) {
                await page.keyboard.press(key);
                await expect.poll(hidden, { message: key }).toBeNull();
            }
        }
    });
}

for (const width of [390, 1440]) {
    test(`the save button and the link form of the editor stay on screen at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 });
        await page.goto('/admin/conventions');
        await page.getByTestId('convention-add').click();
        const form = page.getByTestId('convention-editor');
        await expect(form.getByRole('button', { name: 'Save' })).toBeInViewport({ ratio: 1 });
        await richOf(form, 'noteFr').getByRole('button', { name: 'Link', exact: true }).click();
        const box = await page.locator('.rich-text__link').boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(8);
        expect(box.x + box.width).toBeLessThanOrEqual(width - 8);
    });
}
