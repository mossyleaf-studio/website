import { publish } from './support/shop.mjs';

export default async ({ expect, page, signIn, visitor, shot }) => {
    const guest = await visitor();
    await guest.goto('/');
    await expect(guest.getByRole('heading', { name: 'The website is still growing' })).toBeVisible();
    await shot('01-note-while-closed', guest);

    await signIn();
    await page.goto('/admin/texts');
    const bar = page.getByTestId('publish-bar');
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'false');
    await expect(page.getByTestId('publish-ready-count')).toBeVisible();
    await shot('02-checklist');

    await bar.getByRole('button', { name: 'Publish' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await shot('03-publish-dialog');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'false');

    await publish(page);
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'true');
    await shot('04-published');
    await guest.goto('/');
    await expect(guest).toHaveURL(/\/en\/$/);
    await shot('05-shop-home-for-visitors', guest);

    await publish(page, 'Show the growing note');
    await expect(bar.getByTestId('publish-state')).toHaveAttribute('data-open', 'false');
    await shot('06-closed-again');
    await guest.goto('/');
    await expect(guest.getByRole('heading', { name: 'The website is still growing' })).toBeVisible();
    await expect(guest).toHaveURL(/\/$/);
    await shot('07-note-back', guest);
};
