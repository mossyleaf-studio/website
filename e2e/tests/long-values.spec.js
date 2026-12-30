import { expect, test } from './support/test.js';
import { fillForm, openCheckout, pay, REFERENCE } from './support/orders.js';
import { signIn } from './support/session.js';

const EMAIL = `${'a'.repeat(64)}@${'b'.repeat(31)}.com`;
const TRACKING = 'LA'.repeat(30);
const PHONE = { width: 320, height: 800 };

const expectNoSidewaysScroll = (page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

async function fillContact(page, locale, email) {
    await signIn(page);
    await page.goto(`/beta/${locale}/contact`);
    const form = page.getByTestId('contact-form');
    await form.locator('[name="name"]').fill('Lou');
    await form.locator('[name="email"]').fill(email);
    await form.locator('[name="message"]').fill('Hello, I would like a print of the frog.');
}

for (const locale of ['en', 'fr']) {
    test(`a very long email wraps inside the sent notice (${locale})`, async ({ page }) => {
        await page.setViewportSize(PHONE);
        await page.route(`**/api/shop/${locale}/contact`, (route) => route.fulfill({ status: 204 }));
        await fillContact(page, locale, EMAIL);
        await page.getByTestId('contact-send').click();
        await expect(page.getByTestId('contact-sent')).toContainText(EMAIL);
        await expectNoSidewaysScroll(page);
    });
}

test('a failed send keeps the focus and what was typed, and a second send works from the keyboard', async ({ page }) => {
    const answers = [429, 500, null, 404, 204];
    await page.route('**/api/shop/en/contact', (route) => {
        const status = answers.shift();
        return status === null ? route.abort() : route.fulfill({ status, contentType: 'application/problem+json', body: status === 204 ? '' : '{}' });
    });
    await fillContact(page, 'en', 'lou@example.test');
    const send = page.getByTestId('contact-send');
    const failure = page.getByRole('alert').and(page.getByTestId('contact-failure'));
    const name = page.locator('[name="name"]');

    for (const from of [send, name, send, name]) {
        const answered = answers.length - 1;
        await from.press('Enter');
        await expect.poll(() => answers.length).toBe(answered);
        await expect(failure).toBeFocused();
        await expect(name).toHaveValue('Lou');
        await expect(page.locator('[name="email"]')).toHaveValue('lou@example.test');
        await expect(page.locator('[name="message"]')).toHaveValue(/frog/);
    }

    await page.keyboard.press('Tab');
    await expect(send).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('contact-sent')).toBeFocused();
});

test('a very long email and tracking number wrap on the order pages', async ({ page, browser }) => {
    await signIn(page);
    await openCheckout(page, [{ sku: 'STK-002', quantity: 1 }]);
    await fillForm(page);
    await page.getByLabel('Email', { exact: true }).fill(EMAIL);
    await pay(page);
    await page.getByTestId('fake-sumup-pay').click();
    await expect(page.getByTestId('order-status')).toHaveAttribute('data-state', 'paid');
    const reference = (await page.getByTestId('order-reference').textContent()).match(REFERENCE)[0];
    const url = page.url();

    await page.goto('/admin/orders');
    await page.locator(`[data-test="order-row"][data-reference="${reference}"]`).getByRole('link').first().click();
    await page.getByTestId('order-ship').click();
    await page.getByTestId('order-ship-tracking').fill(TRACKING);
    await page.getByTestId('order-ship-submit').click();
    await expect(page.getByTestId('order-tracking')).toContainText(TRACKING);
    await page.setViewportSize(PHONE);
    await expect(page.getByTestId('order-contact')).toContainText(EMAIL);
    await expectNoSidewaysScroll(page);

    await page.goto(url);
    await expect(page.getByTestId('order-tracking-number')).toHaveText(TRACKING);
    await expectNoSidewaysScroll(page);

    const plain = await browser.newContext({ javaScriptEnabled: false, viewport: PHONE, storageState: await page.context().storageState() });
    const reader = await plain.newPage();
    await reader.goto(url);
    await expect(reader.locator('body')).toContainText(TRACKING);
    await expectNoSidewaysScroll(reader);
    await plain.close();
});
