import { expect, test } from './support/test.js';
import { signIn } from './support/session.js';

const cards = (page) => page.getByTestId('product-card');

test.beforeEach(async ({ page }) => {
    await signIn(page);
});

test('a product opens from its card and choosing a variant changes the stock and the quantity bounds', async ({ page }) => {
    await page.goto('/beta/en/category/stickers');
    await cards(page).filter({ hasText: 'Washi tape set' }).click();
    await expect(page).toHaveURL(/\/beta\/en\/shop\/washi-tape-set$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Washi tape set' })).toBeVisible();

    const stock = page.getByTestId('stock-state');
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    await expect(stock).toHaveText('In stock');
    await expect(quantity).toHaveAttribute('max', '10');

    await page.getByLabel('Blue').check({ force: true });
    await expect(stock).toHaveText('Last pieces');
    await expect(quantity).toHaveAttribute('max', '2');
    await page.getByRole('button', { name: 'One more' }).click();
    await expect(quantity).toHaveValue('2');
    await expect(page.getByRole('button', { name: 'One more' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'One more' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Add to basket' })).toBeVisible();
});

test('the price follows the variant picked', async ({ page }) => {
    await page.goto('/beta/en/shop/moss-print');
    const price = page.locator('[data-price]');
    await expect(price).toHaveText('€18.00');

    await page.getByLabel('A3').check({ force: true });
    await expect(price).toHaveText('€28.00');
    await expect(price.locator('*')).toHaveCount(0);
});

test('a product price has one size for euros and cents without JavaScript', async ({ browser, page }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, storageState: await page.context().storageState() });
    const visitor = await context.newPage();
    for (const [locale, amount] of [['en', '€18.00'], ['fr', '18,00']]) {
        await visitor.goto(`/beta/${locale}/shop/moss-print`);
        await expect(visitor.locator('[data-price]')).toContainText(amount);
        await expect(visitor.locator('[data-price] *')).toHaveCount(0);
    }
    await context.close();
});

test('the language switch keeps the product page', async ({ page }) => {
    await page.goto('/beta/fr/shop/moss-print');
    await expect(page.getByRole('heading', { level: 1, name: 'Tirage Mousse' })).toBeVisible();
    await page.locator('nav[data-languages]').first().getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/beta\/en\/shop\/moss-print$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Moss print' })).toBeVisible();
});

test('showing another photo keeps the gallery the same size', async ({ page }) => {
    await page.goto('/beta/en/shop/moss-print');
    const thumbs = page.getByTestId('gallery-thumb');
    const cover = page.getByTestId('product-gallery').locator('img').first();
    const thumbsTop = () => thumbs.first().evaluate((thumb) => thumb.getBoundingClientRect().top + window.scrollY);
    await expect(thumbs).toHaveCount(2);
    await expect(cover).toHaveJSProperty('complete', true);
    const before = await thumbsTop();
    await thumbs.nth(1).click();
    await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(cover).toHaveJSProperty('complete', true);
    expect(await thumbsTop()).toBe(before);
    await thumbs.first().click();
    await expect(cover).toHaveJSProperty('complete', true);
    expect(await thumbsTop()).toBe(before);
});

test('a product without a photo shows one meadow square where the gallery is, with or without JavaScript', async ({ browser, page }) => {
    await page.goto('/beta/en/category/stickers');
    const card = cards(page).filter({ hasText: 'Leaf sticker pack' }).locator(':scope > :first-child');
    const [meadow, radius] = await card.evaluate((blank) => [getComputedStyle(blank).backgroundColor, getComputedStyle(blank).borderRadius]);
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 1440, height: 500 }]) {
        const squares = [];
        for (const javaScriptEnabled of [true, false]) {
            const context = await browser.newContext({ javaScriptEnabled, viewport, storageState: await page.context().storageState() });
            const visitor = await context.newPage();
            await visitor.goto('/beta/en/shop/leaf-sticker-pack');
            const blank = visitor.locator(javaScriptEnabled ? '[data-test="gallery-blank"]' : '.shop-prerender__frame > .shop-prerender__blank');
            await expect(blank).toHaveCSS('background-color', meadow);
            await expect(blank).toHaveCSS('border-radius', radius);
            await expect(blank).toBeEmpty();
            await expect(visitor.getByRole('region', { name: 'Photos' })).toHaveCount(0);
            const square = await blank.boundingBox();
            const title = await visitor.getByRole('heading', { level: 1 }).boundingBox();
            expect(Math.abs(square.width - square.height)).toBeLessThan(1);
            if (viewport.width === 390) expect(square.y + square.height).toBeLessThanOrEqual(title.y);
            else expect(square.x + square.width / 2).toBeLessThan(title.x);
            const trail = await visitor.getByRole('navigation', { name: 'Breadcrumb' }).boundingBox();
            squares.push([square.x, square.y - trail.y - trail.height, square.width].map(Math.round));
            await context.close();
        }
        expect(squares[1]).toEqual(squares[0]);
    }
});

const boxes = async (locator) => Promise.all((await locator.all()).map((item) => item.boundingBox()));

test('card prices have one size and stay under their own title beside a title on two lines, with or without JavaScript', async ({ browser, page }) => {
    for (const javaScriptEnabled of [true, false]) {
        for (const width of [360, 1440]) {
            const context = await browser.newContext({ javaScriptEnabled, viewport: { width, height: 900 }, storageState: await page.context().storageState() });
            const visitor = await context.newPage();
            for (const url of ['/beta/en/category/stickers', '/beta/en/', '/beta/en/shop/washi-tape-set']) {
                await visitor.goto(url);
                const shown = visitor.locator('a:has(> [data-card-title])').filter({ visible: true });
                await expect(shown.nth(1)).toBeVisible();
                await expect(visitor.locator('[data-card-price] *'), url).toHaveCount(0);
                await shown.nth(1).locator('[data-card-title]').evaluate((title) => (title.textContent = 'Moss'));
                await shown.first().locator('[data-card-title]').evaluate((title) => (title.textContent = 'A very long sticker title '.repeat(8)));
                const [long, neighbour] = await Promise.all([0, 1].map((index) => shown.nth(index).evaluate((card) => {
                    const [photo, title, price] = [':first-child', '[data-card-title]', '[data-card-price]'].map((part) => card.querySelector(part).getBoundingClientRect());
                    return { top: photo.top, lines: Math.round(title.height / parseFloat(getComputedStyle(card.querySelector('[data-card-title]')).lineHeight)), gap: Math.round(price.top - title.bottom) };
                })));
                expect([long.lines, neighbour.lines], url).toEqual([2, 1]);
                expect(neighbour.gap, url).toBe(long.gap);
                expect(neighbour.top, url).toBe(long.top);
            }
            await context.close();
        }
    }
});

test('at 1440px a category page has 5 grid tracks of square cards, and the same collection tiles with or without JavaScript', async ({ browser, page }) => {
    const tileLayout = [];
    for (const javaScriptEnabled of [true, false]) {
        const context = await browser.newContext({ javaScriptEnabled, viewport: { width: 1440, height: 900 }, storageState: await page.context().storageState() });
        const visitor = await context.newPage();
        await visitor.goto('/beta/en/category/stickers');
        const grid = visitor.locator('[data-products]').first();
        const tracks = await grid.evaluate((list) => getComputedStyle(list).gridTemplateColumns.split(' ').length);
        expect(tracks).toBe(5);
        const cards = await boxes(grid.locator(':scope > li'));
        expect(cards.length).toBeGreaterThan(1);
        for (const box of await boxes(grid.locator(':scope > li > a > :first-child'))) expect(Math.abs(box.width - box.height)).toBeLessThan(1);
        await visitor.goto('/beta/en/');
        const tiles = visitor.locator('[data-collection-tiles] > li');
        const photos = await boxes(tiles.locator(':scope > a > :first-child'));
        const labels = await boxes(tiles.locator(':scope > a > :nth-child(2)'));
        const items = await boxes(tiles);
        expect(photos.length).toBeGreaterThan(0);
        for (const box of photos) expect(Math.abs(box.width / box.height - 4 / 3)).toBeLessThan(0.01);
        tileLayout.push(photos.map((photo, index) => [Math.round(labels[index].y - photo.y - photo.height), Math.round(items[index].height)]));
        await context.close();
    }
    expect(tileLayout[1]).toEqual(tileLayout[0]);
});

test('choosing a format then a variant puts that combination in the cart, and a missing or sold out one cannot be bought', async ({ page }) => {
    await page.goto('/beta/en/shop/clover-sticky-notes');
    const format = page.locator('#shop').getByRole('group', { name: 'Size' });
    const variant = page.locator('#shop').getByRole('group', { name: 'Variant' });
    const add = page.getByTestId('add-to-cart');
    await expect(format.getByRole('radio', { name: '15x15' })).toBeChecked();
    await expect(variant.getByRole('radio', { name: 'Green' })).toBeChecked();
    await expect(variant.getByRole('radio', { name: 'Red Sold out' })).toBeEnabled();

    await variant.getByRole('radio', { name: 'Red' }).check();
    await expect(add).toBeDisabled();
    await expect(format.getByRole('radio', { name: '8x8 Not offered' })).toBeEnabled();

    await format.getByRole('radio', { name: '8x8' }).check();
    await expect(variant.getByRole('radio', { name: 'Green' })).toBeChecked();
    await add.click();
    await expect(page.getByTestId('cart-added')).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mossyleaf.cart')).lines)).toEqual([{ sku: 'STK-004-8-G', quantity: 1 }]);
});
