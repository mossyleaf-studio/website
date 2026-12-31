import { expect, test } from './support/test.js';
import { signIn } from './support/session.js';

const header = (page) => page.locator('#shop header.site-header');
const button = (page) => header(page).locator('[data-menu="collections"]');
const collections = (page) => header(page).locator('[data-collections]');
const chips = (page) => page.locator('#shop [data-filters] nav');
const picker = (page) => page.locator('#shop [data-picker]');
const choice = (page, name) => picker(page).locator('a[data-filter]').filter({ hasText: name });
const scrolled = (page) => page.evaluate(() => window.scrollY);
const chip = (page, name) => chips(page).locator('a[data-filter]').filter({ hasText: name });
const cards = (page) => page.getByTestId('product-card');

test.beforeEach(async ({ page }) => {
    await signIn(page);
});

test('the Collections panel lists the collections and a click opens the collection', async ({ page }) => {
    await page.goto('/beta/en/');
    await button(page).click();
    await expect(collections(page).getByRole('link')).toHaveText(['Forest critters', 'Autumn market Hidden']);
    await expect(header(page).locator('#menu-collections').getByRole('heading')).toBeHidden();

    await page.keyboard.press('Escape');
    await expect(collections(page)).toBeHidden();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(collections(page).getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/beta\/en\/collection\/forest-critters$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Forest critters' })).toBeVisible();
    await expect(cards(page)).toHaveCount(3);
    await expect(button(page)).toHaveAttribute('aria-current', 'true');
    await button(page).click();
    await expect(collections(page).getByRole('link', { name: 'Forest critters' })).toHaveAttribute('aria-current', 'page');
    await expect(collections(page).getByRole('link', { name: 'Autumn market' })).not.toHaveAttribute('aria-current');
    await expect(header(page).locator('[data-menu="categories"]')).not.toHaveAttribute('aria-current');
});

test('the category pills and the collection picker combine and each is undone alone', async ({ page }) => {
    await page.goto('/beta/en/shop');
    await expect(chips(page)).toHaveAccessibleName('Filter by category');
    await expect(chip(page, 'All')).toHaveAttribute('aria-current', 'true');
    await page.evaluate(() => {
        window.__kept = true;
    });

    await chip(page, 'Paper goods').click();
    await expect(page).toHaveURL(/\/beta\/en\/category\/cards$/);
    await expect(cards(page)).toHaveCount(2);
    await expect(chip(page, 'Paper goods')).toBeFocused();

    await picker(page).locator('summary').click();
    await choice(page, 'Forest critters').click();
    await expect(page).toHaveURL(/\/category\/cards\?collection=forest-critters$/);
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1, name: 'Paper goods, Forest critters' })).toBeVisible();
    await expect(picker(page).locator('summary')).toBeFocused();

    await chip(page, 'All').click();
    await expect(page).toHaveURL(/\/beta\/en\/collection\/forest-critters$/);
    await picker(page).locator('summary').click();
    await choice(page, 'All collections').click();
    await expect(page).toHaveURL(/\/beta\/en\/shop$/);
    expect(await page.evaluate(() => window.__kept)).toBe(true);
});

test('the picker works with the keyboard and closes with Escape or a click elsewhere', async ({ page }) => {
    await page.goto('/beta/en/shop');
    const summary = picker(page).locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(choice(page, 'All collections')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(choice(page, 'All collections')).toBeHidden();
    await expect(summary).toBeFocused();

    await page.keyboard.press('Space');
    await expect(choice(page, 'Forest critters')).toBeVisible();
    await page.locator('#shop main h1').click();
    await expect(choice(page, 'Forest critters')).toBeHidden();
});

test('a filter keeps the scroll, another link does not', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 500 });
    await page.goto('/beta/en/shop');
    await chip(page, 'All').evaluate((link) => link.scrollIntoView({ block: 'start' }));
    const before = await scrolled(page);
    expect(before).toBeGreaterThan(0);

    await chip(page, 'Paper goods').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/category\/cards$/);
    await expect(chip(page, 'Paper goods')).toBeFocused();
    expect(await scrolled(page)).toBeGreaterThan(0);

    const kept = await scrolled(page);
    await cards(page).first().evaluate((card) => (card.closest('a') ?? card.querySelector('a')).click());
    await expect(page).toHaveURL(/\/beta\/en\/shop\/[^/]+$/);
    await page.goBack();
    await expect(page).toHaveURL(/category\/cards$/);
    await expect.poll(() => scrolled(page)).toBe(kept);

    await page.locator('#shop [data-breadcrumb]').getByRole('link', { name: 'Shop' }).click();
    await expect(page).toHaveURL(/\/beta\/en\/shop$/);
    await expect(page.locator('#shop')).toBeFocused();
    await expect.poll(() => scrolled(page)).toBe(0);
});

test('without JavaScript the header, the pills and the picker are links', async ({ page, browser }) => {
    const crawler = await browser.newContext({ javaScriptEnabled: false, storageState: await page.context().storageState() });
    const view = await crawler.newPage();
    await view.goto('/beta/en/category/cards');
    await expect(view.locator('[data-collections] a[href="/beta/en/collection/forest-critters"]')).toHaveCount(1);
    await expect(chip(view, 'Paper goods')).toHaveAttribute('aria-current', 'true');
    await picker(view).locator('summary').click();
    await choice(view, 'Forest critters').click();
    await expect(view).toHaveURL(/category\/cards\?collection=forest-critters$/);
    await expect(view.locator('#shop main')).toContainText('Postcard set');
    await chip(view, 'All').click();
    await expect(view).toHaveURL(/\/beta\/en\/collection\/forest-critters$/);
    await crawler.close();
});
