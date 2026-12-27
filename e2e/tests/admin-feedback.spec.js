import { expect, test } from './support/test.js';
import { signIn, unique } from './support/session.js';

test('a save button keeps its width while it loads and shows it saved, and two messages stack', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/texts');
    const identity = page.getByTestId('section-identity');
    const save = identity.locator('button[type="submit"]');
    const size = () => save.evaluate((button) => [button.offsetWidth, button.offsetHeight]);
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await page.route('**/api/admin/texts/identity', async (route) => {
        await held;
        await route.continue();
    });

    await identity.getByLabel('Introduction (English)').fill(unique('Frogs'));
    const before = await size();
    await save.click();
    await expect(save).toHaveAttribute('aria-busy', 'true');
    await expect(save).toHaveAccessibleName('Save');
    expect(await size()).toEqual(before);

    release();
    await expect(save).toHaveAccessibleName('Saved');
    expect(await size()).toEqual(before);

    await identity.getByLabel('Introduction (English)').fill(unique('Ferns'));
    await save.click();
    const messages = page.getByTestId('toast');
    await expect(messages).toHaveCount(2);
    await expect.poll(async () => {
        const [first, second] = [await messages.nth(0).boundingBox(), await messages.nth(1).boundingBox()];
        return Math.abs(first.y - second.y) >= Math.min(first.height, second.height);
    }).toBe(true);
    await messages.nth(0).getByRole('button', { name: 'Close' }).click();
    await expect(messages).toHaveCount(1);
    await expect(save).toHaveAccessibleName('Save');
});

test('a closed or swiped message is still seen moving as it leaves', async ({ page }) => {
    await signIn(page);
    await page.goto('/admin/texts');
    const identity = page.getByTestId('section-identity');
    const message = page.getByTestId('toast');
    const leaving = () => page.evaluate(() => new Promise((resolve) => {
        const seen = new MutationObserver(() => {
            const animation = document.querySelector('.toast[data-state="closed"]')?.getAnimations()[0];
            if (!animation) return;
            seen.disconnect();
            resolve(animation.animationName);
        });
        seen.observe(document.body, { subtree: true, attributes: true });
    }));
    const raise = async () => {
        await identity.getByLabel('Introduction (English)').fill(unique('Moss'));
        await identity.locator('button[type="submit"]').click();
        await expect(message).toHaveCount(1);
    };

    await raise();
    const closed = leaving();
    await message.getByRole('button', { name: 'Close' }).click();
    expect(await closed).toMatch(/^toast-out/);
    await expect(message).toHaveCount(0);

    await raise();
    const swiped = leaving();
    const box = await message.boundingBox();
    await page.mouse.move(box.x + 40, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 160, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
    expect(await swiped).toMatch(/^toast-swipe-out/);
    await expect(message).toHaveCount(0);
});
