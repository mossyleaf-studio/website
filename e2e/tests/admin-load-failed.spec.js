import { expect, test } from './support/test.js';
import { signIn } from './support/session.js';
import { measureLayout } from './support/measure.js';

const PAGES = [
    {
        path: '/admin/texts',
        api: '/api/admin/texts',
        sentences: { en: 'The texts could not be loaded', fr: 'Impossible de charger les textes' },
        content: '[data-test^="section-"]',
        complete: async (page) => expect(page.locator('[data-test^="section-"]')).toHaveCount(7),
    },
    {
        path: '/admin/legal',
        api: '/api/admin/legal-pages',
        sentences: { en: 'The legal pages could not be loaded', fr: 'Impossible de charger les pages légales' },
        content: '.legal-page__card',
        complete: async (page, [first]) => {
            await expect(page.getByTestId(`legal-tab-${first.kind}`)).toHaveAttribute('aria-pressed', 'true');
            await expect(page.getByTestId('legal-form').locator('[data-name="text"]').getByRole('textbox')).toContainText(first.text.match(/\p{L}{4,}/u)[0]);
        },
    },
    {
        path: '/admin/settings',
        api: '/api/admin/shipping-zones',
        sentences: { en: 'The shipping zones could not be loaded', fr: 'Impossible de charger les zones de livraison' },
        content: '.shipping-page__zones',
        complete: async (page, zones) => {
            await expect(page.locator('.shipping-page__zones form')).toHaveCount(zones.length);
            for (const { code, price, enabled } of zones) {
                await expect(page.getByTestId(`zone-${code}-price`)).toHaveValue(new RegExp(`^${Math.floor(price / 100)}\\b`));
                await expect(page.getByTestId(`zone-${code}-enabled`)).toBeChecked({ checked: enabled });
            }
        },
    },
];

const RETRY = { en: 'Try again', fr: 'Réessayer' };
const failure = { status: 500, contentType: 'application/problem+json', body: '{}' };

const open = async (page, path) => {
    await page.goto('/admin/links');
    await page.locator(`a[href="${path}"]`).first().click();
};

test.beforeEach(async ({ page }) => {
    await signIn(page);
});

for (const { path, api, sentences, content, complete } of PAGES) {
    test(`a failed load of ${path} says so and retries`, async ({ page }) => {
        const stored = await (await page.request.get(api)).json();
        let answer = (route) => route.fulfill(failure);
        await page.route(`**${api}`, (route) => answer(route));
        await open(page, path);
        const retry = page.getByRole('button', { name: RETRY.en });
        await expect(page.getByText(sentences.en, { exact: true })).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator(content)).toHaveCount(0);

        let release;
        const held = new Promise((resolve) => { release = resolve; });
        answer = async (route) => { await held; await route.abort(); };
        await retry.press('Enter');
        await expect(retry).toHaveAttribute('aria-busy', 'true');
        await expect(page.getByText(sentences.en, { exact: true })).toBeVisible();
        release();
        await expect(retry).not.toHaveAttribute('aria-busy');
        await expect(retry).toBeFocused();

        answer = (route) => route.continue();
        await retry.press('Enter');
        await expect(retry).toHaveCount(0);
        await expect(page.locator('#main')).toBeFocused();
        await complete(page, stored);
        await page.locator('a[href="/admin/links"]').first().click();
        await expect(page).toHaveURL(/\/admin\/links$/);
        await page.locator(`a[href="${path}"]`).first().click();
        await complete(page, stored);
        await expect(retry).toHaveCount(0);
    });

    test(`the failure of ${path} fits a narrow screen and a retry leaves a moved focus alone`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 720 });
        let answer = (route) => route.fulfill(failure);
        await page.route(`**${api}`, (route) => answer(route));
        for (const language of ['fr', 'en']) {
            await page.context().addCookies([{ name: 'locale', value: language, url: test.info().project.use.baseURL }]);
            await open(page, path);
            await expect(page.getByText(sentences[language], { exact: true })).toBeVisible();
            await expect.poll(() => page.evaluate(measureLayout)).toEqual([]);
        }
        let release;
        const held = new Promise((resolve) => { release = resolve; });
        answer = async (route) => { await held; await route.continue(); };
        const retry = page.getByRole('button', { name: RETRY.en });
        await retry.press('Enter');
        const elsewhere = page.locator('a[href="/admin/links"]').first();
        await elsewhere.focus();
        release();
        await expect(retry).toHaveCount(0);
        await expect(elsewhere).toBeFocused();
    });
}
