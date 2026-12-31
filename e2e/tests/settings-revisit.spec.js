import { expect, test } from './support/test.js';
import { editorOf } from './support/rich.js';
import { signIn, unique } from './support/session.js';

const ZONES = '/api/admin/shipping-zones';
const PAGES = '/api/admin/legal-pages';

let zones;
let pages;

const menu = (page, name) => page.getByRole('link', { name, exact: true }).click();

async function leave(page) {
    await menu(page, 'Orders');
    await expect(page).toHaveURL(/\/admin\/orders$/);
}

async function refuseToLeave(page) {
    const asked = page.waitForEvent('dialog');
    const click = menu(page, 'Orders');
    await (await asked).dismiss();
    await click;
}

async function put(page, url, data) {
    expect((await page.request.put(url, { data })).ok()).toBe(true);
}

async function hold(page, url, answer = (route) => route.continue()) {
    let release;
    const held = new Promise((resolve) => {
        release = resolve;
    });
    await page.route(`**${url}`, async (route) => {
        await held;
        await answer(route);
    });
    return release;
}

test.beforeEach(async ({ page }) => {
    await signIn(page);
    zones = await (await page.request.get(ZONES)).json();
    pages = await (await page.request.get(PAGES)).json();
});

test.afterEach(async ({ page }) => {
    for (const { code, price, freeFrom, enabled } of zones) await put(page, `${ZONES}/${code}`, { price, freeFrom, enabled });
    for (const { kind, text, textFr } of pages) await put(page, `${PAGES}/${kind}`, { text, textFr });
});

test('an untouched shipping form follows newer data on a second visit, after a save too', async ({ page }) => {
    const price = page.getByTestId('zone-france-price');
    await menu(page, 'Shipping');
    await price.fill('');
    await Promise.all([page.waitForResponse((response) => response.url().endsWith(`${ZONES}/france`) && response.ok()), page.getByTestId('zone-france-save').click()]);
    await leave(page);
    await put(page, `${ZONES}/france`, { price: 777, freeFrom: 8800, enabled: false });

    await menu(page, 'Shipping');
    await expect(price).toHaveValue('7.77');
    await expect(page.getByTestId('zone-france-free-from')).toHaveValue('88.00');
    await expect(page.getByTestId('zone-france-enabled')).not.toBeChecked();
    await leave(page);
});

test('an edited shipping zone is kept when newer data arrives, and the others follow', async ({ page }) => {
    await menu(page, 'Shipping');
    await expect(page.getByTestId('zone-france-price')).toBeVisible();
    await leave(page);
    await put(page, `${ZONES}/france`, { price: 778, freeFrom: null, enabled: true });
    await put(page, `${ZONES}/eu`, { price: 999, freeFrom: null, enabled: true });
    const release = await hold(page, ZONES);

    await menu(page, 'Shipping');
    await page.getByTestId('zone-france-price').fill('abc');
    release();
    await expect(page.getByTestId('zone-eu-price')).toHaveValue('9.99');
    await expect(page.getByTestId('zone-france-price')).toHaveValue('abc');
    await refuseToLeave(page);
    await expect(page).toHaveURL(/\/admin\/settings$/);
});

test('untouched legal pages follow newer data on a second visit', async ({ page }) => {
    const [first] = pages;
    const form = page.getByTestId('legal-form');
    const text = unique('Newer');
    await menu(page, 'Legal pages');
    await expect(editorOf(form, 'text')).toBeVisible();
    await leave(page);
    await put(page, `${PAGES}/${first.kind}`, { text, textFr: `${text} fr` });

    await menu(page, 'Legal pages');
    await expect(editorOf(form, 'text')).toHaveText(text);
    await expect(editorOf(form, 'textFr')).toHaveText(`${text} fr`);
    await leave(page);
});

test('an edited legal page is kept when newer data arrives, and a page opened before it follows', async ({ page }) => {
    const [first, second] = pages;
    const form = page.getByTestId('legal-form');
    const text = unique('Newer');
    for (const { kind } of [first, second]) await put(page, `${PAGES}/${kind}`, { text: 'Plain', textFr: 'Simple' });
    await menu(page, 'Legal pages');
    await expect(editorOf(form, 'text')).toBeVisible();
    await leave(page);
    for (const { kind } of [first, second]) await put(page, `${PAGES}/${kind}`, { text, textFr: `${text} fr` });
    const release = await hold(page, PAGES);

    await menu(page, 'Legal pages');
    await editorOf(form, 'text').fill('Typed here');
    await page.getByTestId(`legal-tab-${second.kind}`).click();
    release();
    await expect(editorOf(form, 'text')).toHaveText(text);
    await expect(editorOf(form, 'textFr')).toHaveText(`${text} fr`);
    await page.getByTestId(`legal-tab-${first.kind}`).click();
    await expect(editorOf(form, 'text')).toHaveText('Typed here');
    await refuseToLeave(page);
    await expect(page).toHaveURL(/\/admin\/legal$/);
});

test('text typed while a legal page is saved stays in the form and unsaved', async ({ page }) => {
    const [first] = pages;
    const form = page.getByTestId('legal-form');
    const english = editorOf(form, 'text');
    const save = form.locator('button[type="submit"]');
    await put(page, `${PAGES}/${first.kind}`, { text: 'Plain', textFr: 'Simple' });
    await menu(page, 'Legal pages');
    await english.fill('Sent');
    await editorOf(form, 'textFr').fill('Simple ');
    const release = await hold(page, `${PAGES}/${first.kind}`);
    await save.click();
    await english.press('End');
    await page.keyboard.type(' and more');
    release();
    await expect(save).not.toHaveAttribute('aria-busy');
    await page.keyboard.type('!');
    await expect(english).toHaveText('Sent and more!');
    await expect(editorOf(form, 'textFr')).toHaveText('Simple');
    await refuseToLeave(page);

    await save.click();
    await expect(save).not.toHaveAttribute('aria-busy');
    await leave(page);

    await menu(page, 'Legal pages');
    const releaseAgain = await hold(page, `${PAGES}/${first.kind}`);
    await save.click();
    await editorOf(form, 'textFr').fill('Tapé');
    releaseAgain();
    await expect(save).not.toHaveAttribute('aria-busy');
    await expect(editorOf(form, 'textFr')).toHaveText('Tapé');
    await refuseToLeave(page);
});

test('a legal text put back during a save is kept and unsaved, after a visit to another page too', async ({ page }) => {
    const [first, second] = pages;
    const form = page.getByTestId('legal-form');
    const save = form.locator('button[type="submit"]');
    await put(page, `${PAGES}/${first.kind}`, { text: 'Plain', textFr: 'Simple' });
    await menu(page, 'Legal pages');
    await editorOf(form, 'text').fill('Sent');
    const release = await hold(page, `${PAGES}/${first.kind}`);
    await save.click();
    await editorOf(form, 'text').fill('Plain');
    await page.getByTestId(`legal-tab-${second.kind}`).click();
    release();
    await expect(save).not.toHaveAttribute('aria-busy');
    await page.getByTestId(`legal-tab-${first.kind}`).click();
    await expect(editorOf(form, 'text')).toHaveText('Plain');
    await expect(editorOf(form, 'textFr')).toHaveText('Simple');
    await refuseToLeave(page);
});

test('text typed around a failed legal page save stays in the form and unsaved', async ({ page }) => {
    const [first] = pages;
    const form = page.getByTestId('legal-form');
    const english = editorOf(form, 'text');
    const save = form.locator('button[type="submit"]');
    await menu(page, 'Legal pages');
    await english.fill('Before');
    const release = await hold(page, `${PAGES}/${first.kind}`, (route) => route.fulfill({ status: 500, json: { detail: 'Refused here' } }));
    await save.click();
    await english.press('End');
    await page.keyboard.type(' and during');
    release();
    await expect(page.getByTestId('toast')).toContainText('Refused here');
    await expect(english).toHaveText('Before and during');
    await refuseToLeave(page);
});
