import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, test } from 'vitest';

const eslint = new ESLint({ cwd: fileURLToPath(new URL('..', import.meta.url)) });

const refused = async (filePath) => {
    const statement = "import '../useApi.js';\n";
    const [result] = await eslint.lintText(filePath.endsWith('.vue') ? `<script setup>\n${statement}</script>\n` : statement, { filePath });

    return result.messages.some((message) => message.ruleId === 'no-restricted-imports');
};

test('the shop never imports the admin client, from its screens or from its scripts', async () => {
    expect(await refused('assets/vue/presentation/site/pages/APage.vue')).toBe(true);
    expect(await refused('assets/vue/site/thing.js')).toBe(true);
    expect(await refused('assets/vue/presentation/admin/pages/APage.vue')).toBe(false);
}, 30000);
