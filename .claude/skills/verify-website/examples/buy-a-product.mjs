export default async ({ expect, page, signIn, visitor, shot, mails, clearMails }) => {
    await clearMails();
    await signIn();
    await page.goto('/admin/texts');
    const bar = page.getByTestId('publish-bar');
    await bar.getByRole('button', { name: 'Publish' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Publish' }).click();
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'true');
    await shot('01-published');

    const buyer = await visitor();
    await buyer.goto('/en/shop/leaf-sticker-pack');
    await buyer.getByRole('button', { name: 'Add to cart' }).click();
    await expect(buyer.getByTestId('cart-count')).toHaveText('1');
    await buyer.getByTestId('see-cart').click();
    await expect(buyer.getByTestId('cart-line')).toHaveCount(1);
    await shot('02-cart', buyer);

    await buyer.goto('/en/checkout');
    await buyer.getByLabel('Email', { exact: true }).fill('camille@example.test');
    await buyer.getByLabel('Full name').fill('Camille Martin');
    await buyer.getByLabel('Address', { exact: true }).fill('12 rue des Mousses');
    await buyer.getByLabel('Postal code').fill('69001');
    await buyer.getByLabel('City').fill('Lyon');
    await buyer.getByRole('checkbox').check();
    await buyer.getByTestId('checkout-pay').click();
    await buyer.waitForURL(/\/_fake\/sumup\//);
    await shot('03-fake-payment-page', buyer);
    await buyer.getByTestId('fake-sumup-pay').click();
    await expect(buyer.getByTestId('order-status')).toHaveAttribute('data-state', 'paid');
    await shot('04-order-paid', buyer);
    const reference = (await buyer.getByTestId('order-reference').textContent()).match(/ML-[0-9A-Z]{4}-[0-9A-Z]{4}/)[0];
    console.log(`order ${reference}`);

    await expect.poll(async () => (await mails()).length).toBe(2);
    console.log((await mails()).map((mail) => `${mail.To[0].Address}: ${mail.Subject}`).join('\n'));

    await page.goto('/admin/orders');
    await expect(page.locator(`[data-test="order-row"][data-reference="${reference}"]`)).toBeVisible();
    await shot('05-admin-orders');

    await page.goto('/admin/texts');
    await bar.getByRole('button', { name: 'Show the growing note' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Show the growing note' }).click();
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'false');
};
