import { expect, test } from './support/test.js';
import { editorOf, richOf } from './support/rich.js';
import { signIn, unique } from './support/session.js';

test('the terms changed in the admin show on the preview, and the editor keeps unsaved text across tabs and previews through the link the server gives', async ({ page }) => {
    const heading = unique('Fresh terms');
    await signIn(page);
    await page.goto('/admin/legal');
    await page.getByTestId('legal-tab-terms').click();
    const form = page.getByTestId('legal-form');
    await editorOf(form, 'text').fill(heading);
    await Promise.all([page.waitForResponse((response) => response.url().endsWith('/api/admin/legal-pages/terms') && response.ok()), form.getByRole('button', { name: 'Save' }).click()]);

    await page.goto('/beta/en/legal/terms');
    await expect(page.locator('[data-blocks]')).toContainText(heading);
    await expect(page.locator('[data-legal]').getByRole('link', { name: 'Terms of Sale' })).toBeVisible();

    await page.goto('/admin/legal');
    const privacy = page.getByTestId('legal-tab-privacy-policy');
    await privacy.click();
    await expect(privacy).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('legal-tab-terms')).toHaveAttribute('aria-pressed', 'false');
    await expect(editorOf(form, 'text')).not.toHaveText('');

    await editorOf(form, 'text').fill('');
    await editorOf(form, 'textFr').fill('Brouillon en cours.');
    await expect(page.getByTestId('legal-hidden')).toHaveCount(0);

    await page.getByTestId('legal-tab-terms').click();
    await expect(editorOf(form, 'textFr')).not.toHaveText('Brouillon en cours.');
    await privacy.click();
    await expect(editorOf(form, 'text')).toHaveText('');
    await expect(editorOf(form, 'textFr')).toHaveText('Brouillon en cours.');
    await expect(page.getByTestId('legal-preview')).toHaveAttribute('href', '/beta/en/legal/privacy-policy');
});

test('a legal text is formatted with the toolbar, saved as Markdown and shown formatted on the preview', async ({ page }) => {
    const heading = unique('Toolbar terms');
    await signIn(page);
    expect((await page.request.put('/api/admin/legal-pages/terms', { data: { text: 'A plain start.', textFr: '' } })).ok()).toBe(true);
    await page.goto('/admin/legal');
    await page.getByTestId('legal-tab-terms').click();
    const form = page.getByTestId('legal-form');
    const field = richOf(form, 'text');
    const tool = (name) => field.getByRole('button', { name, exact: true });

    await editorOf(form, 'text').fill(heading);
    await tool('Heading').click();
    await expect(tool('Heading')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await tool('Bold').click();
    await page.keyboard.type('Careful');
    await tool('Bold').click();
    await page.keyboard.type(' words');
    await page.keyboard.press('Enter');
    await tool('Bulleted list').click();
    await page.keyboard.type('one');
    await page.keyboard.press('Enter');
    await page.keyboard.type('two');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Read ');
    await tool('Link').click();
    await page.getByLabel('Link address').fill('ftp://example.com/terms');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'https://' })).toBeVisible();
    await page.getByLabel('Link address').fill('https://example.com/terms');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByLabel('Link address')).toHaveCount(0);
    await expect(editorOf(form, 'text')).toBeFocused();
    await page.keyboard.press('Enter');
    await tool('Insert a table').click();
    await expect(tool('Delete the table')).toBeVisible();

    await Promise.all([page.waitForResponse((response) => response.url().endsWith('/api/admin/legal-pages/terms') && response.ok()), form.getByRole('button', { name: 'Save' }).click()]);

    await page.goto('/beta/en/legal/terms');
    const body = page.locator('[data-blocks]');
    await expect(body.locator('h2')).toHaveText(heading);
    await expect(body.locator('strong')).toHaveText('Careful');
    await expect(body.locator('ul li')).toHaveText(['one', 'two']);
    await expect(body.getByRole('link', { name: 'https://example.com/terms' })).toHaveAttribute('href', 'https://example.com/terms');
    await expect(body.locator('table th')).toHaveCount(2);
});
