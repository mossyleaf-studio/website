import { expect, test } from './support/test.js';
import { signIn } from './support/session.js';

const PRODUCT = '/beta/en/shop/washi-tape-set';

const openBlue = async (page) => {
    await page.goto(PRODUCT);
    await page.locator('#shop').getByRole('radio', { name: 'Blue' }).check();
};
const add = (page) => page.getByTestId('add-to-cart').click();
const count = (page) => page.getByTestId('cart-count');

async function rivalOf(browser) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await signIn(page);
    return page;
}

async function takeEveryBlue(page) {
    await openBlue(page);
    await page.getByRole('button', { name: 'One more' }).click();
    await add(page);
    await expect(count(page)).toHaveText('2');
}

test.beforeEach(async ({ page }) => {
    await signIn(page);
});

test('the last pieces go to the first cart, and a page opened before says so to the second', async ({ page, browser }) => {
    await openBlue(page);
    const rival = await rivalOf(browser);
    await takeEveryBlue(rival);

    await add(page);

    await expect(page.getByTestId('cart-added')).toContainText('run out');
    await expect(count(page)).toHaveText('0');
    await rival.context().close();
});

test('once the hour is over and the pieces are taken, the next page says so and corrects the cart, the one after does not', async ({ page, browser, request }) => {
    await page.clock.install();
    await takeEveryBlue(page);
    expect((await request.post('/_fake/reservations/expire')).status()).toBe(204);
    const rival = await rivalOf(browser);
    await takeEveryBlue(rival);
    await page.clock.fastForward('01:00:01');
    await page.evaluate(() => {
        window.__document = 'same';
    });

    await page.locator('#shop [data-menu="categories"]').click();
    await page.locator('#shop [data-categories] a[href$="/category/prints"]').click();

    await expect(page).toHaveURL(/\/category\/prints$/);
    await expect(page.getByTestId('stock-alert')).toContainText('Washi tape set');
    await expect(count(page)).toHaveText('0');
    expect(await page.evaluate(() => window.__document)).toBe('same');

    await page.getByTestId('stock-alert-cart').click();

    await expect(page.getByTestId('cart-empty')).toBeVisible();
    await expect(page.getByTestId('stock-alert')).toHaveCount(0);
    await rival.context().close();
});

test('nothing is added when the shop cannot be reached', async ({ page }) => {
    await openBlue(page);
    await page.route('**/reservation', (route) => route.abort());

    await add(page);

    await expect(page.getByTestId('cart-added')).toContainText('could not be reached');
    await expect(count(page)).toHaveText('0');
});
