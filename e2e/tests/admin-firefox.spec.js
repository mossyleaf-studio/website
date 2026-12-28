import { expect, test } from './support/test.js';
import { addProducts, removeAddedProducts } from './support/orders.js';
import { signIn } from './support/session.js';

test.use({ browserName: 'firefox' });

test('a product dragged in Firefox lands where it is dropped and stays there', async ({ page }) => {
    await signIn(page);
    await removeAddedProducts(page.request);
    await addProducts(page.request, 3);
    await page.goto('/admin/products');
    const rows = page.getByTestId('product-row');
    const references = () => rows.evaluateAll((items) => items.map((item) => item.dataset.reference));
    await expect(rows.first()).toBeVisible();
    const before = await references();

    const saved = page.waitForResponse((response) => response.url().endsWith('/api/admin/products/order') && response.ok());
    await rows.nth(2).locator('.products-page__grip').dragTo(rows.nth(0));
    await saved;
    const after = [before[2], before[0], before[1], ...before.slice(3)];
    await expect.poll(references).toEqual(after);
    await page.reload();
    await expect.poll(references).toEqual(after);
    await removeAddedProducts(page.request);
});
