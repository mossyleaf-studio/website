export async function hold(page, url, answer = (route) => route.continue()) {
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
