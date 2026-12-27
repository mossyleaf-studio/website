import { expect, test } from './support/test.js';
import { signIn } from './support/session.js';

test('the current menu entry is marked and Home leads to the shop home', async ({ page }) => {
    await signIn(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/beta/en/about');
    const navigation = page.locator('#shop .site-header__navigation');
    await expect(navigation.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(navigation.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
    await navigation.getByRole('link', { name: 'Home' }).click();
    await expect(page).toHaveURL(/\/beta\/en\/$/);
    await expect(navigation.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await expect(navigation.getByRole('link', { name: 'About' })).not.toHaveAttribute('aria-current', 'page');
});

test('the admin switches language from the sidebar, remembers it and switches back', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/legal');
    const language = page.getByTestId('switch-language');
    const account = page.getByRole('button', { name: /^(Account|Compte) mossyleaf\.studio$/ });
    await account.click();
    await expect(language).toHaveText('Français');
    await language.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await page.goto('/admin/orders');
    await expect(page.getByRole('link', { name: 'Commandes', exact: true })).toBeVisible();
    await account.click();
    await expect(language).toHaveText('English');
    await language.click();
    await expect(page.getByRole('link', { name: 'Orders', exact: true })).toBeVisible();
});
