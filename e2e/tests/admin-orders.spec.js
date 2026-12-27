import { expect, test } from './support/test.js';
import { MAILPIT, messages, placePaidOrder, stockOf } from './support/orders.js';
import { signIn } from './support/session.js';

const row = (page, reference) => page.locator(`[data-test="order-row"][data-reference="${reference}"]`);

async function openOrder(page, reference, tab = 'toShip') {
    await page.goto('/admin/orders');
    await page.getByTestId(`order-tab-${tab}`).click();
    await row(page, reference).getByRole('link').first().click();
    await expect(page.getByTestId('order-page')).toBeVisible();
}

test.beforeEach(async ({ page, request }) => {
    await request.delete(`${MAILPIT}/api/v1/messages`);
    await signIn(page);
});

test('a paid order waits to be shipped, shipping it mails the tracking number and the public page follows', async ({ page, request }) => {
    const { reference, url } = await placePaidOrder(page, [{ sku: 'STK-002', quantity: 1 }]);
    await request.delete(`${MAILPIT}/api/v1/messages`);

    await page.goto('/admin/orders');
    await expect(row(page, reference)).toBeVisible();
    await expect(row(page, reference)).toContainText('Camille Martin');
    await expect(row(page, reference).getByTestId('order-test')).toBeVisible();

    await row(page, reference).getByRole('link').first().click();
    await expect(page.getByTestId('order-status')).toContainText('Paid');
    await expect(page.getByTestId('order-address')).toContainText('12 rue des Mousses');
    await expect(page.getByTestId('order-address')).toContainText('69001 Lyon');
    await expect(page.getByTestId('order-contact')).toContainText('camille@example.test');
    await expect(page.getByTestId('order-line')).toHaveCount(1);

    await page.getByTestId('order-ship').click();
    await page.getByTestId('order-ship-tracking').fill('LA123456789FR');
    await page.getByTestId('order-ship-submit').click();
    await expect(page.getByTestId('order-status')).toContainText('Shipped');
    await expect(page.getByTestId('order-tracking')).toContainText('LA123456789FR');

    await expect.poll(async () => (await messages(request)).length).toBe(1);
    const [mail] = await messages(request);
    expect(mail.To.map((address) => address.Address)).toEqual(['camille@example.test']);
    expect(mail.Subject).toContain(reference);
    const body = await (await request.get(`${MAILPIT}/api/v1/message/${mail.ID}`)).json();
    expect(body.Text).toContain('LA123456789FR');

    await page.goto('/admin/orders');
    await page.getByTestId('order-tab-shipped').click();
    await expect(row(page, reference)).toBeVisible();
    await page.getByTestId('order-tab-toShip').click();
    await expect(row(page, reference)).toHaveCount(0);

    await page.goto(url);
    await expect(page.getByTestId('order-status')).toHaveAttribute('data-state', 'shipped');
    await expect(page.getByTestId('order-tracking-number')).toHaveText('LA123456789FR');
});

test('cancelling a paid order puts its units back and the public page says cancelled', async ({ page }) => {
    const before = await stockOf(page, 'STK-002');
    const { reference, url } = await placePaidOrder(page, [{ sku: 'STK-002', quantity: 2 }]);
    expect(await stockOf(page, 'STK-002')).toBe(before - 2);

    await openOrder(page, reference);
    await page.getByTestId('order-cancel').getByRole('button').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel the order' }).click();
    await expect(page.getByTestId('order-status')).toContainText('Cancelled');
    await expect(page.getByTestId('order-cancel')).toHaveCount(0);
    await expect(page.getByTestId('order-ship')).toHaveCount(0);

    expect(await stockOf(page, 'STK-002')).toBe(before);
    await page.goto(url);
    await expect(page.getByTestId('order-status')).toHaveAttribute('data-state', 'cancelled');
});

test('orders are paged above 20, a tab or a search goes back to page 1 and the pager waits for a bulk action', async ({ page }) => {
    const orders = Array.from({ length: 27 }, (entry, index) => ({
        id: `paged-${index}`,
        reference: `ML-PAGE-${String(index).padStart(4, '0')}`,
        placedAt: '2026-05-01T10:00:00+00:00',
        name: 'Camille Martin',
        email: 'camille@example.test',
        country: 'FR',
        units: 1,
        total: 500,
        status: index < 25 ? 'paid' : 'shipped',
        test: false,
    }));
    await page.route('**/api/admin/orders', (route) => route.fulfill({ json: orders }));
    let release;
    const held = new Promise((done) => { release = done; });
    await page.route('**/api/admin/orders/**', async (route) => {
        await held;
        await route.abort();
    });
    await page.goto('/admin/links');
    await page.getByRole('link', { name: 'Orders', exact: true }).click();

    const rows = page.getByTestId('order-row');
    const pager = page.getByTestId('orders-pagination');
    const second = pager.getByRole('button', { name: 'Page 2', exact: true });
    await expect(rows).toHaveCount(20);
    await expect(page.getByTestId('order-count-toShip')).toHaveText('25');
    await expect(page.getByTestId('order-count-shipped')).toHaveText('2');
    await second.click();
    await expect(rows).toHaveCount(5);

    await page.getByTestId('order-tab-shipped').click();
    await expect(rows).toHaveCount(2);
    await page.getByTestId('order-tab-toShip').click();
    await expect(rows).toHaveCount(20);

    await second.click();
    await page.getByTestId('order-search').fill('camille');
    await expect(rows).toHaveCount(20);

    await page.getByTestId('select-all').click();
    await page.getByTestId('bulk-ship').getByRole('button').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Ship 20 orders' }).click();
    await expect(second).toBeDisabled();
    release();
});
