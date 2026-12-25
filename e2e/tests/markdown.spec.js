import { expect, test } from './support/test.js';
import { signIn } from './support/session.js';

const CELLS = Array.from({ length: 8 }, (_, index) => `column-${index + 1}-with-a-long-title`);
const TEXT = [
    '# Top heading',
    '### Third level',
    'A **bold**, *italic*, ~~struck~~ and `coded` line.\nSecond line.',
    '1. First\n2. Second\n   - Nested',
    '> Quoted words',
    `| ${CELLS.join(' | ')} |\n| ${CELLS.map(() => '---').join(' | ')} |\n| ${CELLS.map((cell) => `${cell}-value`).join(' | ')} |`,
    '---',
    'Unsafe: <script>window.hacked = true</script> [bad](javascript:alert(1)) [old](http://example.com) https://example.com/auto',
].join('\n\n');

async function readTerms(page) {
    const pages = await (await page.request.get('/api/admin/legal-pages')).json();
    const { text, textFr } = pages.find((item) => item.kind === 'terms');
    return { text, textFr };
}

async function saveTerms(page, texts) {
    const response = await page.request.put('/api/admin/legal-pages/terms', { data: texts });
    expect(response.ok()).toBe(true);
}

const normalise = (html) => html.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ').trim();

test('a legal text written in Markdown renders the same with and without JavaScript, never interprets HTML or unsafe links, and keeps a wide table inside its own box', async ({ page, browser }) => {
    await signIn(page);
    const original = await readTerms(page);
    await saveTerms(page, { ...original, text: TEXT });

    try {
        await page.setViewportSize({ width: 390, height: 800 });
        await page.goto('/beta/en/legal/terms');
        const body = page.locator('[data-blocks]');
        await expect(body.locator('h2')).toHaveText('Top heading');
        await expect(body.locator('h3')).toHaveText('Third level');
        await expect(body.locator('h1')).toHaveCount(0);
        await expect(body.locator('strong, em, del, code')).toHaveCount(4);
        await expect(body.locator('ol > li')).toHaveCount(2);
        await expect(body.locator('ol ul li')).toHaveCount(1);
        await expect(body.locator('blockquote')).toHaveCount(1);
        await expect(body.locator('hr')).toHaveCount(1);
        await expect(body.locator('table th')).toHaveCount(CELLS.length);
        await expect(body.locator('p', { hasText: 'Second line.' }).locator('br')).toHaveCount(1);
        await expect(body.locator('script')).toHaveCount(0);
        expect(await page.evaluate(() => window.hacked)).toBeUndefined();
        await expect(body.locator('a')).toHaveCount(1);
        await expect(body.locator('a')).toHaveAttribute('href', 'https://example.com/auto');
        await expect(body).toContainText('<script>window.hacked = true</script>');

        const box = body.locator('.md__table');
        expect(await box.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

        const withScript = normalise(await body.innerHTML());
        const bare = await (await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 800 }, storageState: await page.context().storageState() })).newPage();
        await bare.goto('/beta/en/legal/terms');
        expect(normalise(await bare.locator('[data-blocks]').innerHTML())).toBe(withScript);
        await bare.context().close();
    } finally {
        await saveTerms(page, original);
    }
});
