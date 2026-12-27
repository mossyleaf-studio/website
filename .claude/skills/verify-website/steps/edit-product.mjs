export default async ({ expect, page, signIn, visitor, shot }) => {
    const t = (id) => page.getByTestId(id);
    await signIn();
    await page.goto('/admin/products');
    const row = page.locator('[data-test="product-row"][data-reference="CRD-002"]');
    await t('product-search').fill('CRD-002');
    await expect(row).toBeVisible();
    await shot('01-list-filtered');
    await row.getByRole('button', { name: /^Actions/ }).click();
    await t('product-edit').click();
    await expect(t('product-form')).toBeVisible();

    await page.locator('input[name="title"]').fill('Dew greeting card, shown');
    await t('product-save').click();
    await expect(t('toast').first()).toBeVisible();
    await shot('02-title-saved');

    await t('product-pick').click();
    await expect(t('product-pick')).toBeChecked();
    await t('product-visibility').click();
    await expect(t('product-visibility')).toBeChecked();
    await shot('03-shown-and-picked');
    await page.reload();
    await expect(t('product-visibility')).toBeChecked();
    await expect(t('product-pick')).toBeChecked();
    await shot('04-after-reload');
    const slug = await t('product-slug').inputValue();
    console.log(`slug ${slug}`);

    await page.goto(`/beta/en/shop/${slug}`);
    await shot('05-preview');
    const guest = await visitor();
    const answer = await guest.request.get(`/en/shop/${slug}`, { maxRedirects: 0 });
    console.log(`public product page while the shop is closed: ${answer.status()}`);
};
