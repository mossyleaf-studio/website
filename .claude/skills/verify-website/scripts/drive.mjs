import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const pw = createRequire('/app/e2e/package.json')('@playwright/test');
const { signInThroughAccounts } = await import('/app/e2e/tests/support/session.js');

const MAILPIT = 'http://mailpit:8025';
const dir = `/app/.claude/verify-evidence/${process.env.RUN_ID}`;
mkdirSync(dir, { recursive: true });

const { chromium, selectors } = pw;
selectors.setTestIdAttribute('data-test');
const browser = await chromium.launch();
const contextOptions = { baseURL: 'http://php-e2e', locale: 'en-GB', timezoneId: 'Europe/Paris', viewport: { width: 1440, height: 900 } };
const context = await browser.newContext(contextOptions);
const problems = [];
const watch = (target) => {
    target.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    target.on('response', (response) => response.status() >= 500 && problems.push(`${response.status()} ${response.url()}`));
    return target;
};
const page = watch(await context.newPage());

const helpers = {
    expect: pw.expect,
    page,
    context,
    browser,
    dir,
    signIn: () => signInThroughAccounts(page),
    visitor: async () => watch(await (await browser.newContext(contextOptions)).newPage()),
    shot: async (name, from = page) => {
        await from.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
        console.log(`shot ${dir.replace("/app/", "")}/${name}.png at ${from.url()}`);
    },
    mails: async () => (await (await fetch(`${MAILPIT}/api/v1/messages`)).json()).messages,
    clearMails: () => fetch(`${MAILPIT}/api/v1/messages`, { method: 'DELETE' }),
};

let failed = false;
try {
    await (await import(pathToFileURL(process.argv[2]).href)).default(helpers);
    console.log('steps finished');
} catch (error) {
    failed = true;
    console.error(error);
    await page.screenshot({ path: `${dir}/failure.png`, fullPage: true }).catch(() => {});
}
if (problems.length) console.log(`browser problems:\n${problems.join('\n')}`);
await browser.close();
process.exit(failed || problems.length ? 1 : 0);
