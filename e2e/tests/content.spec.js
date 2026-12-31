import { expect, test } from './support/test.js';
import { hold } from './support/hold.js';
import { editorOf } from './support/rich.js';
import { PNG, signIn, unique } from './support/session.js';

test.beforeEach(async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/texts');
});

const openMenu = (page, item) => item.getByRole('button', { name: /^Actions: / }).click();

async function saved(page, section, click) {
    await Promise.all([page.waitForResponse((response) => response.url().endsWith(`/api/admin/texts/${section}`) && response.ok()), click]);
}

test('the introduction and the home note are edited from the texts page', async ({ page }) => {
    const intro = unique('Tiny frogs and ferns');
    const identity = page.getByTestId('section-identity');
    await identity.getByLabel('Introduction (English)').fill(intro);
    await saved(page, 'identity', identity.getByRole('button', { name: 'Save' }).click());
    await expect(page.getByTestId('toast').first()).toContainText('Saved.');

    const note = page.getByTestId('section-home-note');
    await editorOf(note, 'text').fill('Come and see the shop.');
    await page.keyboard.press('ArrowLeft');
    for (let index = 0; index < 4; index += 1) await page.keyboard.press('Shift+ArrowLeft');
    await note.getByRole('button', { name: 'Link', exact: true }).click();
    await page.getByLabel('Link address').fill('https://www.etsy.com/shop/mossyleafstudio');
    await page.getByRole('button', { name: 'Apply' }).click();
    await saved(page, 'home-note', note.getByRole('button', { name: 'Save' }).click());

    await page.goto('/beta/note/');
    await expect(page.getByText(intro)).toBeVisible();
    await expect(page.getByRole('link', { name: 'shop', exact: true })).toHaveAttribute('href', 'https://www.etsy.com/shop/mossyleafstudio');
});

test('text typed while a text section is saved stays in the form and unsaved', async ({ page }) => {
    const url = '/api/admin/texts/about';
    const before = await (await page.request.get('/api/admin/texts')).json();
    const about = page.getByTestId('section-about');
    const english = about.locator('input[name="title"]');
    const french = about.locator('input[name="titleFr"]');
    const text = editorOf(about, 'text');
    const other = page.getByTestId('section-gallery').locator('input[name="title"]');
    const save = about.locator('button[type="submit"]');
    try {
        await english.fill('Sent');
        await french.fill('Envoyé ');
        await text.fill('Sent text');
        const release = await hold(page, url);
        await save.click();
        await english.fill('Sent title and more');
        await other.fill('Typed in another section');
        await text.press('End');
        await page.keyboard.type(' and more');
        release();
        await expect(save).not.toHaveAttribute('aria-busy');
        await page.keyboard.type('!');
        await expect(english).toHaveValue('Sent title and more');
        await expect(french).toHaveValue('Envoyé');
        await expect(text).toHaveText('Sent text and more!');
        await expect(other).toHaveValue('Typed in another section');
        await expect(save).toBeEnabled();

        await saved(page, 'about', save.click());
        await expect(save).toBeDisabled();

        await english.fill('Cancelled');
        const releaseAgain = await hold(page, url);
        await save.click();
        await about.getByRole('button', { name: 'Cancel' }).click();
        releaseAgain();
        await expect(save).not.toHaveAttribute('aria-busy');
        await expect(english).toHaveValue('Sent title and more');
        await expect(save).toBeEnabled();
    } finally {
        const { aboutTitle: title, aboutTitleFr: titleFr, aboutText: body, aboutTextFr: textFr } = before;
        expect((await page.request.put(url, { data: { title, titleFr, text: body, textFr } })).ok()).toBe(true);
    }
});

test('a French text is typed next to the English one, and its absence is flagged', async ({ page }) => {
    const french = unique('Dessins récents');
    const gallery = page.getByTestId('section-gallery');
    const title = gallery.getByLabel('Title above the drawings (Français)');
    await expect(title).toHaveAttribute('lang', 'fr');
    await expect(gallery.getByLabel('Title above the drawings (English)')).toHaveAttribute('lang', 'en');
    await expect(gallery.getByTestId('missing-translation')).toHaveText('Empty: French pages show the English text.');

    await title.fill(french);
    await expect(gallery.getByTestId('missing-translation')).toHaveCount(0);
    await saved(page, 'gallery', gallery.getByRole('button', { name: 'Save' }).click());
    await page.reload();
    await expect(title).toHaveValue(french);

    await page.goto('/beta/en/');
    await expect(page.getByText(french)).toHaveCount(0);

    await page.goto('/admin/texts');
    await title.fill('');
    await saved(page, 'gallery', gallery.getByRole('button', { name: 'Save' }).click());
    await expect(gallery.getByTestId('missing-translation')).toBeVisible();
});

test('any Google font is typed on the texts page and used by the draft', async ({ page }) => {
    const fonts = page.getByTestId('section-fonts');
    await fonts.getByLabel('Titles').fill('Caveat');
    await fonts.getByLabel('Text').fill('Patrick Hand');
    await expect(fonts.getByRole('figure').locator('p').first()).toHaveCSS('font-family', /Caveat/);
    await Promise.all([
        page.waitForResponse((response) => response.url().endsWith('/api/admin/texts/fonts/body') && response.ok()),
        fonts.getByRole('button', { name: 'Save' }).click(),
    ]);
    await expect(page.getByTestId('toast').first()).toContainText('Saved.');

    await page.goto('/beta/note/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /Caveat/);
    await expect(page.locator('body')).toHaveCSS('font-family', /Patrick Hand/);

    await page.goto('/beta/en/');
    await expect(page.locator('#site-navigation a').first()).toHaveCSS('font-family', /Patrick Hand/);
    await expect(page.getByRole('heading', { level: 1 }).first()).toHaveCSS('font-family', /Caveat/);

    await page.goto('/admin/texts');
    await fonts.getByLabel('Titles').fill('Nope Sans');
    await fonts.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('toast').first()).toContainText('Google Fonts has no font called “Nope Sans”');

    await fonts.getByLabel('Titles').fill('');
    await fonts.getByLabel('Text').fill('');
    await Promise.all([
        page.waitForResponse((response) => response.url().endsWith('/api/admin/texts/fonts/body') && response.ok()),
        fonts.getByRole('button', { name: 'Save' }).click(),
    ]);
});

test('a link is added, moved to the top and shown on the contact page', async ({ page }) => {
    const title = unique('Ko-fi');
    await page.getByRole('link', { name: 'Links' }).click();
    await page.getByRole('button', { name: 'Add a link' }).click();

    const editor = page.getByTestId('link-editor');
    await editor.getByLabel('Title (English)').fill(title);
    await editor.getByLabel('Title (Français)').fill('Offrir un café');
    await editor.getByLabel('Description (English)').fill('Buy the studio a coffee');
    await editor.getByLabel('Address').fill('https://ko-fi.com/mossyleaf');
    await editor.getByRole('radio', { name: 'Green dots' }).click();
    await editor.getByRole('button', { name: 'Save' }).click();

    const row = page.getByTestId('link-row').filter({ hasText: title });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Edit' }).click();
    await expect(editor.getByLabel('Title (Français)')).toHaveValue('Offrir un café');
    await expect(editor.getByTestId('missing-translation')).toHaveText('Empty: French pages show the English text.');
    await editor.getByRole('button', { name: 'Cancel' }).click();
    while ((await page.getByTestId('link-row').first().textContent()).includes(title) === false) {
        await Promise.all([
            page.waitForResponse((response) => response.url().endsWith('/api/admin/links/order') && response.ok()),
            openMenu(page, row).then(() => page.getByRole('menuitem', { name: 'Move up' }).click()),
        ]);
    }

    await page.goto('/beta/en/contact');
    await expect(page.getByTestId('contact-links').getByRole('listitem').first()).toContainText(title);

    await page.goto('/admin/links');
    await openMenu(page, page.getByTestId('link-row').filter({ hasText: title }));
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByTestId('link-row').filter({ hasText: title })).toHaveCount(0);
});

test('an image is uploaded, featured without losing the description being typed, described, then deleted', async ({ page }) => {
    await page.goto('/admin/images');
    await page.locator('input[type="file"]').setInputFiles(PNG);
    const card = page.getByTestId('artwork-card').first();
    await expect(card).toBeVisible();

    await card.getByLabel(/Description.*English/).fill('A fern unrolling');
    await card.getByLabel(/Description.*Français/).fill('Une fougère qui se déroule');
    await openMenu(page, card);
    await page.getByRole('menuitem', { name: 'Feature' }).click();
    await expect(card.getByText('Featured', { exact: true })).toBeVisible();
    await expect(card.getByLabel(/Description.*English/)).toHaveValue('A fern unrolling');
    await expect(card.getByLabel(/Description.*Français/)).toHaveValue('Une fougère qui se déroule');
    await Promise.all([
        page.waitForResponse((response) => response.url().includes('/api/admin/artworks/') && response.request().method() === 'PUT' && response.ok()),
        card.getByRole('button', { name: 'Save the description' }).click(),
    ]);
    await expect(card.getByLabel(/Description.*Français/)).toHaveValue('Une fougère qui se déroule');

    await page.goto('/beta/note/');
    await expect(page.getByRole('img', { name: 'A fern unrolling' })).toBeVisible();

    await page.goto('/admin/images');
    await openMenu(page, page.getByTestId('artwork-card').first());
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByTestId('artwork-card')).toHaveCount(0);
});
