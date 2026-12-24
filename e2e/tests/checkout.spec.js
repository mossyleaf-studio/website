import { expect, test } from './support/test.js';
import { fillForm, MAILPIT, messages, openCheckout, pay, REFERENCE, stockOf } from './support/orders.js';
import { signIn } from './support/session.js';

test.beforeEach(async ({ page, request }) => {
    await request.delete(`${MAILPIT}/api/v1/messages`);
    await signIn(page);
});

test('a paid order says so, is mailed to the customer and the studio, takes the stock and empties the cart', async ({ page, request }) => {
    const before = await stockOf(page, 'STK-002');
    await openCheckout(page, [{ sku: 'STK-002', quantity: 2 }]);
    await expect(page.getByTestId('checkout-test-card')).toContainText('4200 0000 0000 0091');
    await fillForm(page);
    await pay(page);
    await page.getByTestId('fake-sumup-pay').click();

    await expect(page).toHaveURL(/\/beta\/en\/order\//);
    await expect(page.getByTestId('order-status')).toHaveAttribute('data-state', 'paid');
    await expect(page.getByTestId('order-test')).toBeVisible();
    expect(await page.getByTestId('order-test').evaluate((label) => getComputedStyle(label).color)).toBe('rgb(88, 62, 47)');
    const reference = (await page.getByTestId('order-reference').textContent()).match(REFERENCE)[0];

    await expect.poll(async () => (await messages(request)).length).toBe(2);
    const mails = await messages(request);
    const confirmation = mails.find((mail) => mail.To.some((address) => address.Address === 'camille@example.test'));
    const notice = mails.find((mail) => mail.To.some((address) => address.Address === 'studio@mossyleaf.test'));
    expect(confirmation.Subject).toContain('[TEST]');
    expect(confirmation.Subject).toContain(reference);
    expect(notice.Subject).toContain(reference);
    expect(notice.ReplyTo.map((address) => address.Address)).toEqual(['camille@example.test']);

    expect(await stockOf(page, 'STK-002')).toBe(before - 2);
    await page.goto('/beta/en/cart');
    await expect(page.getByTestId('cart-empty')).toBeVisible();
});

test('a declined payment says nothing was charged, keeps the cart and sends no mail', async ({ page, request }) => {
    const before = await stockOf(page, 'STK-002');
    await openCheckout(page, [{ sku: 'STK-002', quantity: 1 }]);
    await fillForm(page);
    await pay(page);
    await page.getByTestId('fake-sumup-decline').click();

    await expect(page.getByTestId('order-status')).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('order-state')).toContainText('did not go through');
    expect(await messages(request)).toHaveLength(0);
    expect(await stockOf(page, 'STK-002')).toBe(before);
    await page.getByTestId('order-cart').click();
    await expect(page.getByTestId('cart-line')).toHaveCount(1);
});

test('a second buyer of the last unit is told the cart changed once the first one lost the reservation', async ({ page, browser, request }) => {
    const units = await stockOf(page, 'STK-003-B');
    await openCheckout(page, [{ sku: 'STK-003-B', quantity: units }]);
    await fillForm(page);
    expect((await request.post('/_fake/reservations/expire')).status()).toBe(204);

    const other = await browser.newContext();
    const rival = await other.newPage();
    await signIn(rival);
    await openCheckout(rival, [{ sku: 'STK-003-B', quantity: 1 }]);
    await fillForm(rival);
    await pay(rival);

    await page.getByRole('checkbox').check();
    await page.getByTestId('checkout-pay').click();
    await expect(page.getByTestId('checkout-outdated')).toBeVisible();
    await expect(page).toHaveURL(/\/beta\/en\/checkout$/);

    await rival.getByTestId('fake-sumup-decline').click();
    await expect(rival.getByTestId('order-status')).toHaveAttribute('data-state', 'failed');
    await deleteOrders(rival);
    await other.close();
});

test('a declined card keeps the last pieces: the order offers the payment page again and the cart keeps them', async ({ page }) => {
    const units = await stockOf(page, 'STK-003-B');
    await openCheckout(page, [{ sku: 'STK-003-B', quantity: units }]);
    await fillForm(page);
    await pay(page);
    await page.getByTestId('fake-sumup-decline').click();

    await expect(page.getByTestId('order-status')).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('order-pay')).toBeVisible();
    await page.getByTestId('order-cart').click();
    await expect(page.getByTestId('cart-line')).toHaveCount(1);
    await expect(page.getByTestId('cart-issues')).toHaveCount(0);
    await deleteOrders(page);
});

test('the address is chosen from the list with the keyboard, a mistyped one is corrected and a wrong postal code is told on leaving the field', async ({ page }) => {
    await openCheckout(page, [{ sku: 'STK-002', quantity: 1 }]);
    const street = page.getByLabel('Address', { exact: true });
    const postalCode = page.getByLabel('Postal code');
    const city = page.getByLabel('City');

    await street.pressSequentially('8 boul');
    await expect(page.getByTestId('address-suggestion')).toHaveCount(2);
    await street.press('ArrowDown');
    await street.press('Enter');
    await expect(street).toHaveValue('8 Boulevard du Port');
    await expect(postalCode).toHaveValue('95000');
    await expect(city).toHaveValue('Cergy');
    await expect(page.getByTestId('address-suggestion')).toHaveCount(0);

    await postalCode.fill('9500');
    await city.focus();
    await expect(postalCode).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('checkout-form')).toBeVisible();

    await postalCode.fill('95000');
    await street.fill('8 boulevard du pot');
    await city.focus();
    await page.getByTestId('address-use').click();
    await expect(street).toHaveValue('8 Boulevard du Port');
    await expect(page.getByTestId('address-advice')).toHaveCount(0);

    await street.fill('1 rue nulle part');
    await city.focus();
    await expect(page.getByTestId('address-advice')).toBeVisible();
    await expect(page.getByTestId('address-use')).toHaveCount(0);
    await expect(page.getByTestId('checkout-pay')).toBeEnabled();
});

async function deleteOrders(page) {
    for (const order of await (await page.request.get('/api/admin/orders')).json()) {
        if (order.status !== 'paid' && order.status !== 'shipped') await page.request.delete(`/api/admin/orders/${order.id}`);
    }
}
