import { expect, test } from './support/test.js';
import { fillCart, fillForm, MAILPIT, messages, openCheckout, pay, REFERENCE, stockOf } from './support/orders.js';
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

const QUOTE = '**/api/shop/en/quote';
const sticker = (quantity) => [{ sku: 'STK-002', quantity }];

async function holdQuote(page) {
    let hold;
    const held = new Promise((resolve) => { hold = resolve; });
    let first = true;
    await page.route(QUOTE, (route) => {
        if (!first) return route.fallback();
        first = false;
        return hold(route);
    });
    return () => held;
}

const reprice = 'a cart changed in another tab is priced anew';

async function otherTab(page, context) {
    await fillCart(page, sticker(1));
    const other = await context.newPage();
    await other.goto('/beta/en/shop');
    return (lines) => other.evaluate((value) => localStorage.setItem('mossyleaf.cart', JSON.stringify({ lines: value, country: 'FR' })), lines);
}

async function heldCheckout(page) {
    const held = await holdQuote(page);
    await page.goto('/beta/en/checkout');
    const route = await held();
    await expect(page.getByTestId('checkout-pay')).toContainText('Working out');
    await page.evaluate(() => window.addEventListener('storage', () => { document.body.dataset.changed = 'yes'; }));
    return route;
}

const answers = {
    good: { release: (route) => route.continue(), rendered: (page) => expect(page.getByTestId('checkout-pay')).toBeEnabled() },
    failed: { release: (route) => route.fulfill({ status: 500 }), rendered: (page) => expect(page.getByTestId('checkout-quote-failure')).toBeVisible() },
};

async function inOrder(page, order, { release, rendered }, change, lines) {
    const route = await heldCheckout(page);
    if (order === 'answer first') {
        await release(route);
        await rendered(page);
        await change(lines);
    } else {
        await change(lines);
        await expect(page.locator('body')).toHaveAttribute('data-changed', 'yes');
        await release(route);
    }
}

const goods = (page) => page.getByTestId('checkout-summary-toggle').or(page.getByTestId('summary-goods')).filter({ visible: true });

for (const order of ['answer first', 'change first']) {
    for (const [name, answer] of Object.entries(answers)) {
        test(`${reprice}: ${name} quote, ${order}`, async ({ page, context }) => {
            const change = await otherTab(page, context);
            await inOrder(page, order, answer, async (lines) => {
                await page.getByLabel('Email', { exact: true }).fill('camille@example.test');
                await change(lines);
            }, sticker(2));
            await expect(goods(page)).toContainText('8.');
            await expect(page.getByTestId('checkout-pay')).toBeEnabled();
            await expect(page.getByTestId('checkout-pay')).toContainText('€');
            await expect(page.getByTestId('checkout-quote-failure')).toHaveCount(0);
            await expect(page.getByLabel('Email', { exact: true })).toHaveValue('camille@example.test');
            await expect(page.getByLabel('Email', { exact: true })).toBeFocused();
        });

        test(`a cart emptied in another tab is left: ${name} quote, ${order}`, async ({ page, context }) => {
            const change = await otherTab(page, context);
            await inOrder(page, order, answer, change, []);
            await expect(page).toHaveURL(/\/beta\/en\/cart$/);
        });
    }
}

const RESERVATION = '**/api/shop/en/reservation';
const outdatedNotice = (page) => page.getByTestId('checkout-outdated');
const comeBack = (page) => page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));

for (const way of ['Try again', 'a return to the page']) {
    test(`${way} says what it corrected in the cart`, async ({ page }) => {
        await fillCart(page, [...sticker(1), { sku: 'GONE-1', quantity: 1 }]);
        await page.evaluate(() => localStorage.setItem('mossyleaf.reservation', JSON.stringify({ id: 'a'.repeat(32), until: Date.now() + 600000 })));
        let quotes = 0;
        await page.route(QUOTE, (route) => (++quotes === 1 ? route.fulfill({ status: 500 }) : route.continue()));
        await page.goto('/beta/en/checkout');
        const retry = page.getByRole('button', { name: 'Try again' });
        await expect(retry).toBeVisible();
        await expect(page.getByTestId('checkout-pay')).toHaveText('Pay');
        await expect(page.getByTestId('checkout-pay')).toBeDisabled();

        if (way === 'Try again') await retry.press('Enter');
        else await comeBack(page);

        await expect(page.getByRole('alert').and(outdatedNotice(page))).toBeVisible();
        await expect(page.getByTestId('checkout-pay')).toBeEnabled();
        if (way === 'Try again') await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

        await page.getByLabel('Country').selectOption('BE');
        await expect(outdatedNotice(page)).toHaveCount(0);
    });
}

test('a return to the page with an unchanged cart says nothing', async ({ page }) => {
    await openCheckout(page, sticker(1));
    const quoted = page.waitForResponse(QUOTE);
    await comeBack(page);
    await quoted;

    await expect(page.getByTestId('checkout-pay')).toBeEnabled();
    await expect(outdatedNotice(page)).toHaveCount(0);
});

for (const second of ['answers', 'fails']) {
    test(`a correction is still told when its reservation fails and the next price ${second}`, async ({ page, context }) => {
        const change = await otherTab(page, context);
        await page.goto('/beta/en/checkout');
        await expect(page.getByTestId('checkout-pay')).toBeEnabled();
        let quotes = 0;
        await page.route(RESERVATION, (route) => route.fulfill({ status: 500 }));
        await page.route(QUOTE, (route) => (++quotes === 2 && second === 'fails' ? route.fulfill({ status: 500 }) : route.continue()));
        await change([...sticker(2), { sku: 'GONE-1', quantity: 1 }]);
        await expect.poll(() => quotes).toBe(2);

        if (second === 'fails') {
            await expect(page.getByTestId('checkout-quote-failure')).toBeVisible();
            await expect(outdatedNotice(page)).toBeVisible();
            await page.getByRole('button', { name: 'Try again' }).click();
        }

        await expect(page.getByTestId('checkout-pay')).toBeEnabled();
        await expect(outdatedNotice(page)).toBeVisible();
    });
}

test('a refused order whose reservation fails still says the total changed, with the total of the summary', async ({ page, context }) => {
    const change = await otherTab(page, context);
    await page.goto('/beta/en/checkout');
    await expect(page.getByTestId('checkout-pay')).toBeEnabled();
    const priced = page.waitForResponse(QUOTE);
    await change(sticker(3));
    await priced;
    await expect(page.getByTestId('checkout-pay')).toBeEnabled();
    await fillForm(page);
    await page.getByRole('checkbox').check();
    await page.route('**/api/shop/en/orders', (route) => route.fulfill({ status: 409, json: {} }));
    await page.route(RESERVATION, (route) => route.fulfill({ status: 500 }));
    await page.route(QUOTE, async (route) => {
        const response = await route.fetch({ postData: { ...route.request().postDataJSON(), lines: sticker(2) } });
        await route.fulfill({ json: { ...(await response.json()), issues: [{ sku: 'STK-002', type: 'reduced', title: 'Sticker' }] } });
    }, { times: 1 });

    const repriced = page.waitForResponse((response) => response.url().endsWith('/quote') && response.request().postDataJSON().lines[0].quantity === 1);
    await page.getByTestId('checkout-pay').click();
    await repriced;

    await expect(page.getByTestId('checkout-pay')).toBeEnabled();
    const total = await page.getByTestId('summary-total').textContent();
    await expect(outdatedNotice(page)).toContainText(total.trim());
    await expect(outdatedNotice(page)).toContainText('Sticker');
});

test('a new price that fails keeps pay disabled, and one that corrects the cart says so once', async ({ page, context }) => {
    const change = await otherTab(page, context);
    let quotes = 0;
    page.on('request', (request) => { if (request.url().endsWith('/api/shop/en/quote')) quotes += 1; });
    await page.goto('/beta/en/checkout');
    await expect(page.getByTestId('checkout-pay')).toBeEnabled();

    await page.route(QUOTE, (route) => route.fulfill({ status: 500 }), { times: 1 });
    await change(sticker(2));
    const retry = page.getByRole('button', { name: 'Try again' });
    await expect(retry).toBeVisible();
    await expect(page.getByTestId('checkout-pay')).toBeDisabled();

    await retry.focus();
    await change([...sticker(2), { sku: 'GONE-1', quantity: 1 }]);
    await expect(page.getByTestId('checkout-outdated')).toBeVisible();
    await expect(page.getByTestId('checkout-pay')).toBeEnabled();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    expect(quotes).toBe(3);

    await change(sticker(3));
    await expect(goods(page)).toContainText('12.');
    await expect(page.getByTestId('checkout-outdated')).toHaveCount(0);
});

test('Try again leaves the focus on the button when it fails and on the title, without scrolling, when it works', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 300 });
    await fillCart(page, sticker(1));
    await page.route(QUOTE, (route) => route.fulfill({ status: 500 }));
    await page.goto('/beta/en/checkout');
    const retry = page.getByRole('button', { name: 'Try again' });
    await retry.click();
    await expect(retry).toBeFocused();

    let held = await holdQuote(page);
    await retry.click();
    const route = await held();
    await page.getByLabel('Email', { exact: true }).focus();
    await route.fulfill({ status: 500 });
    await expect(retry).toBeVisible();
    await expect(page.getByLabel('Email', { exact: true })).toBeFocused();

    await page.unroute(QUOTE);
    await retry.evaluate((button) => button.scrollIntoView({ block: 'start' }));
    await retry.click();
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toBeFocused();
    await expect(title).not.toBeInViewport();
    await expect(page.getByTestId('checkout-outdated')).toHaveCount(0);
});

async function deleteOrders(page) {
    for (const order of await (await page.request.get('/api/admin/orders')).json()) {
        if (order.status !== 'paid' && order.status !== 'shipped') await page.request.delete(`/api/admin/orders/${order.id}`);
    }
}
