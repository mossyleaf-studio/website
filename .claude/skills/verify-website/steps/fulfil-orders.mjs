import { openShop, closeShop, buy } from './support/shop.mjs';

export default async (h) => {
    const { expect, page, signIn, shot, mails, clearMails } = h;
    const t = (id) => page.getByTestId(id);
    await signIn();
    await openShop(h);
    const shipped = await buy(h, { slug: 'leaf-sticker-pack', label: '01-order-to-ship' });
    const cancelled = await buy(h, { slug: 'leaf-sticker-pack', label: '02-order-to-cancel' });
    console.log(`orders ${shipped} ${cancelled}`);

    await page.goto('/admin/orders');
    await expect(t('order-tab-toShip')).toBeVisible();
    await t('order-search').fill(shipped);
    await expect(t('order-row')).toHaveCount(1);
    await shot('03-list-search');
    await t('order-search').fill('');

    await clearMails();
    await page.locator(`[data-test="order-row"][data-reference="${shipped}"]`).getByRole('link').first().click();
    await expect(t('order-status')).toContainText('Paid');
    await shot('04-order-paid');
    await t('order-ship').click();
    await expect(t('order-ship-form')).toBeVisible();
    await t('order-ship-tracking').fill('LA123456789FR');
    await shot('05-ship-dialog');
    await t('order-ship-submit').click();
    await expect(t('order-status')).toContainText('Shipped');
    await expect(t('order-tracking')).toContainText('LA123456789FR');
    await shot('06-order-shipped');
    await expect.poll(async () => (await mails()).length).toBe(1);

    await page.goto('/admin/orders');
    await page.locator(`[data-test="order-row"][data-reference="${cancelled}"]`).getByRole('link').first().click();
    await t('order-cancel').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel the order' }).click();
    await expect(t('order-status')).toContainText('Cancelled');
    await shot('07-order-cancelled');

    await page.goto('/admin/orders');
    await t('order-tab-shipped').click();
    await expect(page.locator(`[data-test="order-row"][data-reference="${shipped}"]`)).toBeVisible();
    await t('select-all').check();
    await expect(t('selection-bar')).toBeVisible();
    await shot('08-shipped-tab-selection');
    await page.keyboard.press('Escape');
    await expect(t('selection-bar')).toBeHidden();

    await closeShop(h);
};
