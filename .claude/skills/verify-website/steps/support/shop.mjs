export const publish = async (page, button = 'Publish') => {
    const bar = page.getByTestId('publish-bar');
    await bar.getByRole('button', { name: button }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: button }).click();
    return bar;
};

export const openShop = async ({ expect, page }) => {
    await page.goto('/admin/texts');
    const bar = await publish(page);
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'true');
};

export const closeShop = async ({ expect, page }) => {
    await page.goto('/admin/texts');
    const bar = await publish(page, 'Show the growing note');
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'false');
};

export const buy = async ({ expect, visitor, shot }, { slug, label }) => {
    const buyer = await visitor();
    await buyer.goto(`/en/shop/${slug}`);
    await buyer.getByRole('button', { name: 'Add to basket' }).click();
    await expect(buyer.getByTestId('cart-count')).toHaveText('1');
    await buyer.goto('/en/checkout');
    await buyer.getByLabel('Email', { exact: true }).fill('camille@example.test');
    await buyer.getByLabel('Full name').fill('Camille Martin');
    await buyer.getByLabel('Address', { exact: true }).fill('12 rue des Mousses');
    await buyer.getByLabel('Postal code').fill('69001');
    await buyer.getByLabel('City').fill('Lyon');
    await buyer.getByRole('checkbox').check();
    await buyer.getByTestId('checkout-pay').click();
    await buyer.waitForURL(/\/_fake\/sumup\//);
    await buyer.getByTestId('fake-sumup-pay').click();
    await expect(buyer.getByTestId('order-status')).toHaveAttribute('data-state', 'paid');
    await shot(`${label}-paid`, buyer);
    return (await buyer.getByTestId('order-reference').textContent()).match(/ML-[0-9A-Z]{4}-[0-9A-Z]{4}/)[0];
};
