import { expect, test } from './support/test.js';
import { editorOf, richOf } from './support/rich.js';
import { signIn, unique } from './support/session.js';

const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

test('a convention added in the admin shows on the preview and as the teaser of the home', async ({ page }) => {
    const name = unique('Fern fair');
    await signIn(page);
    await page.goto('/admin/conventions');
    await expect(page.getByTestId('conventions-upcoming')).toBeVisible();
    await expect(page.getByTestId('conventions-past')).toContainText('Past drawing fair');

    await page.getByTestId('convention-add').click();
    const form = page.getByTestId('convention-editor');
    await form.locator('input[name="name"]').fill(name);
    await form.locator('input[name="place"]').fill('Lyon');
    await form.locator('input[name="startsOn"]').fill(inDays(5));
    await form.locator('input[name="endsOn"]').fill(inDays(6));
    await richOf(form, 'note').getByRole('button', { name: 'Link', exact: true }).click();
    await expect(page.getByLabel('Link address')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Link address')).toHaveCount(0);
    await expect(form).toBeVisible();
    await editorOf(form, 'note').fill('Come and say hello.');
    const [created] = await Promise.all([page.waitForResponse((response) => response.url().endsWith('/api/admin/conventions') && response.request().method() === 'POST' && response.ok()), form.getByRole('button', { name: 'Save' }).click()]);
    const { id } = await created.json();
    try {
        await expect(page.getByTestId('convention-row').filter({ hasText: name })).toBeVisible();

        await page.goto('/beta/en/conventions');
        await expect(page.getByRole('heading', { name })).toBeVisible();
        await expect(page.getByText('Past drawing fair')).toHaveCount(0);

        await page.goto('/beta/en/');
        await expect(page.locator('[data-next-convention]').getByRole('heading', { name })).toBeVisible();

        await page.goto('/admin/conventions');
        await page.getByTestId('convention-row').filter({ hasText: name }).getByRole('button', { name: `Actions: ${name}` }).click();
        await page.getByRole('menuitem', { name: 'Delete' }).click();
        await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
        await expect(page.getByTestId('convention-row').filter({ hasText: name })).toHaveCount(0);
    } finally {
        await page.request.delete(`/api/admin/conventions/${id}`);
    }
});

test('a note over the limit is refused on its field with its accessible name kept, and Escape closes the link form first and the dialog second', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/conventions');
    await page.getByTestId('convention-add').click();
    const form = page.getByTestId('convention-editor');
    await form.locator('input[name="name"]').fill(unique('Long note fair'));
    await form.locator('input[name="place"]').fill('Lyon');
    await form.locator('input[name="startsOn"]').fill(inDays(5));
    await form.locator('input[name="endsOn"]').fill(inDays(6));
    await editorOf(form, 'note').fill('x'.repeat(301));
    await form.getByRole('button', { name: 'Save' }).click();
    await expect(form.getByRole('alert')).toBeVisible();
    await expect(editorOf(form, 'note')).toHaveAttribute('aria-label', 'Note (English)');
    await expect(editorOf(form, 'note')).toHaveAttribute('aria-invalid', 'true');
    await expect(editorOf(form, 'note')).toHaveAttribute('lang', 'en');

    await richOf(form, 'note').getByRole('button', { name: 'Link', exact: true }).click();
    await expect(page.getByLabel('Link address')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(editorOf(form, 'note')).toBeFocused();
    await expect(form).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Discard the input' }).click();
    await expect(form).toHaveCount(0);
});
