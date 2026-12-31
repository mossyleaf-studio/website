import { expect, test } from './support/test.js';
import { signIn } from './support/session.js';

const ZONES = { france: { price: 450, freeFrom: 4000, enabled: true }, eu: { price: 900, freeFrom: null, enabled: true }, world: { price: 1500, freeFrom: null, enabled: true } };

const total = (page) => page.getByTestId('summary-total');
const shipping = (page) => page.getByTestId('summary-shipping');
const save = (page, code) => Promise.all([page.waitForResponse((response) => response.url().endsWith(`/shipping-zones/${code}`) && response.request().method() === 'PUT' && response.ok()), page.getByTestId(`zone-${code}-save`).click()]);

test.beforeEach(async ({ page }) => {
    await signIn(page);
    await page.goto('/beta/en/shop');
    await page.evaluate(() => localStorage.removeItem('mossyleaf.cart'));
});

test('a product added from its page is priced in the cart, which follows quantity, country and threshold and survives a reload', async ({ page }) => {
    await page.goto('/beta/en/shop/leaf-sticker-pack');
    await page.getByRole('button', { name: 'Add to basket' }).click();
    await expect(page.getByTestId('cart-added')).toBeVisible();
    await expect(page).toHaveURL(/\/shop\/leaf-sticker-pack$/);
    await expect(page.getByTestId('cart-count')).toHaveText('1');
    await page.getByRole('button', { name: 'One more' }).click();
    await page.getByRole('button', { name: 'Add to basket' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('3');
    await page.getByTestId('see-cart').click();
    await expect(page).toHaveURL(/\/beta\/en\/cart$/);
    await expect(page.getByTestId('cart-line')).toHaveCount(1);
    await expect(page.getByTestId('cart-link')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('summary-goods')).toContainText('12.00');
    await expect(shipping(page)).toContainText('4.50');
    await expect(total(page)).toContainText('16.50');

    await page.getByRole('button', { name: 'One more' }).click();
    await expect(page.getByTestId('summary-goods')).toContainText('16.00');
    await expect(total(page)).toContainText('20.50');

    const country = page.getByTestId('cart-country');
    await country.selectOption('DE');
    await expect(shipping(page)).toContainText('9.00');
    await expect(total(page)).toContainText('25.00');
    await country.selectOption('JP');
    await expect(shipping(page)).toContainText('15.00');
    await expect(total(page)).toContainText('31.00');

    await country.selectOption('FR');
    await expect(page.getByTestId('missing-for-free')).toBeVisible();
    await page.getByRole('spinbutton', { name: 'Quantity' }).fill('10');
    await page.getByRole('spinbutton', { name: 'Quantity' }).press('Tab');
    await expect(page.getByTestId('summary-goods')).toContainText('40.00');
    await expect(page.getByTestId('missing-for-free')).toHaveCount(0);
    await expect(total(page)).toContainText('40.00');
    await expect(shipping(page)).toContainText('Free');

    await page.reload();
    await expect(page.getByTestId('cart-line')).toHaveCount(1);
    await expect(total(page)).toContainText('40.00');

    await page.goto('/beta/en/shop');
    await page.evaluate(() => localStorage.setItem('mossyleaf.cart', JSON.stringify({ lines: [{ sku: 'STK-002', quantity: 1 }, { sku: 'GONE-001', quantity: 1 }], country: 'FR' })));
    await page.goto('/beta/en/cart');
    await expect(page.getByTestId('cart-issues')).toBeVisible();
    await expect(page.getByTestId('cart-line')).toHaveCount(1);
    await page.reload();
    await expect(page.getByTestId('cart-line')).toHaveCount(1);
    await expect(page.getByTestId('cart-units')).toBeVisible();

    await page.getByTestId('remove-line').click();
    await expect(page.getByTestId('cart-empty')).toBeVisible();
    await expect(page.getByTestId('cart-count')).toHaveText('0');
});

test('on a narrow phone, a long line keeps its name, stepper, amount and Remove apart and inside the page', async ({ page }) => {
    await page.route('**/api/shop/*/quote', async (route) => {
        const response = await route.fetch();
        const quote = await response.json();
        const lines = quote.lines.map((line) => ({ ...line, title: 'Extraordinairement-longue-planche-botanique '.repeat(2), variant: 'Très grand format sur papier aquarelle', unitPrice: 123400, lineTotal: 123400 }));
        await route.fulfill({ response, json: { ...quote, lines } });
    });
    await page.evaluate(() => localStorage.setItem('mossyleaf.cart', JSON.stringify({ lines: [{ sku: 'STK-002', quantity: 1 }], country: 'FR' })));

    for (const locale of ['en', 'fr']) {
        for (const width of [360, 345, 320, 305]) {
            await page.setViewportSize({ width, height: 700 });
            await page.goto(`/beta/${locale}/cart`);
            await expect(page.getByTestId('line-total')).toContainText('234');
            const faults = await page.getByTestId('cart-line').evaluate((line) => {
                const boxes = ['.cart-line__product', '.cart-line__quantity .quantity-stepper__controls', '.cart-line__total', '.cart-line__remove'].map((selector) => line.querySelector(selector).getBoundingClientRect());
                const overlap = boxes.some((a, i) => boxes.slice(i + 1).some((b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5));
                const outside = boxes.some((box) => box.right > document.documentElement.clientWidth + 0.5);
                return { overlap, outside, scrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth };
            });
            expect(faults, `${locale} ${width}px`).toEqual({ overlap: false, outside: false, scrolls: false });
        }
    }
});

test('a new zone price is live in the cart, and a zone turned off leaves the country list', async ({ page }) => {
    try {
        await page.goto('/admin/settings');
        await page.getByTestId('zone-france-price').fill('6.20');
        await save(page, 'france');

        await page.goto('/beta/en/shop/leaf-sticker-pack');
        await page.evaluate(() => localStorage.setItem('mossyleaf.cart', JSON.stringify({ lines: [{ sku: 'STK-002', quantity: 1 }], country: 'FR' })));
        await page.goto('/beta/en/cart');
        await expect(shipping(page)).toContainText('6.20');

        await page.goto('/admin/settings');
        await page.getByTestId('zone-world-enabled').click();
        await save(page, 'world');

        await page.goto('/beta/en/cart');
        await expect(page.getByTestId('cart-country').locator('option[value="DE"]')).toHaveCount(1);
        await expect(page.getByTestId('cart-country').locator('option[value="JP"]')).toHaveCount(0);
    } finally {
        for (const [code, body] of Object.entries(ZONES)) await page.request.put(`/api/admin/shipping-zones/${code}`, { data: body });
    }
});

test('Try again leaves the focus on the button when it fails and on the title when it works, on a full or an emptied cart', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 300 });
    const title = page.getByRole('heading', { level: 1 });
    const retry = page.getByTestId('cart-retry');

    for (const [sku, shown] of [['STK-002', 'cart-line'], ['GONE-001', 'cart-empty']]) {
        await page.goto('/beta/en/shop');
        await page.evaluate((value) => localStorage.setItem('mossyleaf.cart', JSON.stringify({ lines: [{ sku: value, quantity: 1 }], country: 'FR' })), sku);
        await page.route('**/api/shop/en/{quote,reservation}', (route) => route.fulfill({ status: 500 }));
        await page.goto('/beta/en/cart');
        await retry.click();
        await expect(retry).toBeFocused();
        await page.unroute('**/api/shop/en/{quote,reservation}');
        await retry.click();
        await expect(page.getByTestId(shown)).toBeVisible();
        await expect(title).toBeFocused();
    }
});

test('without JavaScript, the basket title sits at the same left edge as with it', async ({ page, browser }) => {
    await page.goto('/beta/en/cart');
    await expect(page.getByTestId('cart-empty')).toBeVisible();
    const withScript = await page.getByRole('heading', { level: 1 }).boundingBox();
    const context = await browser.newContext({ javaScriptEnabled: false, storageState: await page.context().storageState(), viewport: page.viewportSize() });
    const plain = await context.newPage();
    await plain.goto(page.url());
    const withoutScript = await plain.getByRole('heading', { level: 1 }).boundingBox();
    await context.close();
    expect(Math.abs(withoutScript.x - withScript.x)).toBeLessThan(1);
});
