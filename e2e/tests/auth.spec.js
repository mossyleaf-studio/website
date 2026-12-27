import { expect, test } from './support/test.js';
import { OUTSIDER, signInThroughAccounts, signInWithAccount } from './support/session.js';

test('the home page needs no account, the draft previews do', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('mossyleaf.studio');
    await expect(page.getByRole('link', { name: 'Etsy' })).toHaveAttribute('href', 'https://www.etsy.com/shop/mossyleafstudio');
    await expect(page.getByRole('complementary', { name: 'Draft preview' })).toHaveCount(0);

    for (const preview of ['/beta/', '/beta/note/', '/beta/fr/']) {
        await page.goto(preview);
        await expect(page.locator('input[name="username"]')).toBeVisible();
    }
});

test('an editor signs in with their mossyleaf account and signs out', async ({ page }) => {
    await signInThroughAccounts(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Orders' })).toBeVisible();

    await page.getByRole('button', { name: 'Account mossyleaf.studio' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await page.waitForURL(/endsession|\/$/);
});

test('an account outside the mossyleaf-studio group is turned away', async ({ page }) => {
    await page.goto('/admin/');
    await signInWithAccount(page, OUTSIDER);
    await expect(page.getByRole('alert')).toContainText('does not have access');
    await expect(page.getByRole('link', { name: 'Back to the site' })).toBeVisible();
});
