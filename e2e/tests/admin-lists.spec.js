import { expect, test } from './support/test.js';
import { signIn, unique } from './support/session.js';

const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const focusOnBody = (page) => page.evaluate(() => document.activeElement === document.body);

test.beforeEach(async ({ page }) => {
    await signIn(page);
});

test('a link moves by the arrow keys and the menu across the page edge, keeps the focus through Cancel and deletion, and a refused move says so', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const created = [];
    try {
        for (let index = 0; index < 21; index += 1) {
            const title = unique(`Paged ${index}`);
            const response = await page.request.post('/api/admin/links', { data: { title, description: 'Paged', url: 'https://example.com', tape: 'leaf' } });
            expect(response.ok()).toBe(true);
            created.push((await response.json()).id);
        }
        await page.goto('/admin/links');
        const rows = page.getByTestId('link-row');
        await expect(rows).toHaveCount(20);
        const moved = await rows.last().getAttribute('data-id');
        const row = page.locator(`[data-test="link-row"][data-id="${moved}"]`);
        const handle = row.getByRole('button', { name: /^Move / });
        await handle.focus();
        await page.keyboard.press('ArrowDown');
        await expect(rows.first()).toHaveAttribute('data-id', moved);
        await expect(handle).toBeFocused();

        const menu = row.getByRole('button', { name: /^Actions: / });
        await menu.click();
        await page.getByRole('menuitem', { name: 'Delete' }).click();
        await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
        await expect(menu).toBeFocused();
        await menu.click();
        await page.getByRole('menuitem', { name: 'Delete' }).click();
        await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
        await expect(row).toHaveCount(0);
        await expect.poll(() => focusOnBody(page)).toBe(false);

        await page.route('**/api/admin/links/order', (route) => route.fulfill({ status: 422, contentType: 'application/problem+json', body: '{"detail":"Refused order."}' }));
        const held = await rows.evaluateAll((all) => all.map((one) => one.dataset.id));
        await rows.first().getByRole('button', { name: /^Move / }).focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.getByText('Refused order.', { exact: true })).toBeVisible();
        await expect.poll(() => rows.evaluateAll((all) => all.map((one) => one.dataset.id))).toEqual(held);
    } finally {
        for (const id of created) await page.request.delete(`/api/admin/links/${id}`);
    }
});

test('a deleted convention leaves the focus on the page', async ({ page }) => {
    const name = unique('Gone fair');
    const response = await page.request.post('/api/admin/conventions', { data: { name, place: 'Lyon', startsOn: inDays(5), endsOn: inDays(6), note: '', url: '' } });
    expect(response.ok()).toBe(true);
    await page.goto('/admin/conventions');
    const row = page.getByTestId('convention-row').filter({ hasText: name });
    await row.getByRole('button', { name: `Actions: ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(row).toHaveCount(0);
    await expect.poll(() => focusOnBody(page)).toBe(false);
});

test('a failed load of the links says so and retries', async ({ page }) => {
    await page.goto('/admin/texts');
    await page.route('**/api/admin/links', (route) => route.fulfill({ status: 500, contentType: 'application/problem+json', body: '{}' }));
    await page.getByRole('link', { name: 'Links' }).click();
    const retry = page.getByRole('button', { name: 'Try again' });
    await expect(retry).toBeVisible();
    await expect(page.getByText('No link yet')).toHaveCount(0);
    const failedAgain = page.waitForResponse('**/api/admin/links');
    await retry.press('Enter');
    await failedAgain;
    await expect(retry).not.toHaveAttribute('aria-busy');
    await expect(retry).toBeFocused();
    await page.unroute('**/api/admin/links');
    await retry.press('Enter');
    await expect(retry).toHaveCount(0);
    await expect(page.locator('#main')).toBeFocused();
});
