import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, test } from 'vitest';
import { exceptions, wideComposables } from '../eslint.config.js';

const root = new URL('..', import.meta.url);
const eslint = new ESLint({ cwd: fileURLToPath(root) });
const RULES = ['no-restricted-imports', 'no-restricted-syntax', 'no-restricted-globals', 'vue/no-restricted-syntax', 'vue/no-v-html'];

async function lint(code, filePath) {
    const [result] = await eslint.lintText(code, { filePath });

    return result.messages.filter((message) => RULES.includes(message.ruleId));
}

const script = (statement, filePath) => (filePath.endsWith('.vue') ? `<script setup>\n${statement}\n</script>\n` : `${statement}\n`);
const refused = async (specifier, filePath) => {
    const statements = [`import '${specifier}';`, `export * from '${specifier}';`, `import('${specifier}');`];
    const found = await Promise.all(statements.map((statement) => lint(script(statement, filePath.replace('.vue', '.js')), filePath.replace('.vue', '.js'))));
    if (filePath.endsWith('.vue')) found.push(await lint(script(`import '${specifier}';`, filePath), filePath), await lint(script(`import('${specifier}');`, filePath), filePath));

    return found.map((messages) => messages.length > 0);
};

test.each([
    ['assets/vue/domain/a.js', '../infrastructure/x.js'],
    ['assets/vue/domain/a.js', '../application/x.js'],
    ['assets/vue/domain/a.js', '../presentation/ui/x.js'],
    ['assets/vue/domain/a.js', '../i18n/x.js'],
    ['assets/vue/domain/a.js', 'vue'],
    ['assets/vue/infrastructure/a.js', '../application/x.js'],
    ['assets/vue/infrastructure/a.js', '../presentation/ui/x.js'],
    ['assets/vue/infrastructure/a.js', '../i18n/x.js'],
    ['assets/vue/application/a.js', '../presentation/composables/x.js'],
    ['assets/vue/i18n/a.js', '../infrastructure/x.js'],
    ['assets/vue/i18n/a.js', '../application/x.js'],
    ['assets/vue/i18n/a.js', '../presentation/ui/x.js'],
    ['assets/vue/presentation/ui/A.vue', '../../infrastructure/x.js'],
    ['assets/vue/presentation/composables/a.js', '../../infrastructure/x.js'],
    ['assets/vue/presentation/ui/A.vue', '../admin/x.js'],
    ['assets/vue/presentation/ui/A.vue', '../../site/x.js'],
    ['assets/vue/presentation/site/pages/A.vue', '../../admin/AdminShell.vue'],
    ['assets/vue/presentation/site/pages/A.vue', '../../../admin/x.js'],
    ['assets/vue/presentation/admin/pages/A.vue', '../../site/ShopApp.vue'],
    ['assets/vue/presentation/admin/pages/A.vue', '../../../site/x.js'],
    ['assets/vue/site/a.js', '../admin/x.js'],
    ['assets/vue/admin/a.js', '../site/x.js'],
    ['assets/vue/site/a.js', '../infrastructure/useApi.js'],
])('%s never imports %s', async (filePath, specifier) => {
    expect(await refused(specifier, filePath)).not.toContain(false);
}, 30000);

test.each([
    ['assets/vue/domain/a.js', './x.js'],
    ['assets/vue/infrastructure/a.js', '../domain/x.js'],
    ['assets/vue/application/a.js', '../infrastructure/x.js'],
    ['assets/vue/presentation/admin/pages/A.vue', '../../../application/x.js'],
    ['assets/vue/i18n/a.js', '../domain/x.js'],
])('%s imports %s', async (filePath, specifier) => {
    expect(await refused(specifier, filePath)).not.toContain(true);
}, 30000);

test('the rules on awaited get(), index keys and v-html hold next to the import rules', async () => {
    const template = '<template>\n<div v-html="x" />\n<div v-for="(row, index) in rows" :key="index"><input></div>\n</template>\n';
    const code = `<script setup>\nconst a = ref(); a.value = await api.get('/x');\n</script>\n${template}`;

    for (const filePath of ['assets/vue/presentation/admin/pages/A.vue', 'assets/vue/presentation/site/pages/CartPage.vue']) {
        expect((await lint(code, filePath)).map((message) => message.ruleId).sort()).toEqual(['no-restricted-syntax', 'vue/no-restricted-syntax', 'vue/no-v-html']);
    }
}, 30000);

test.each(['window.localStorage.clear();', 'sessionStorage.clear();', "window.fetch('/');", 'new XMLHttpRequest();'])('only infrastructure/ runs %s', async (statement) => {
    expect(await lint(statement, 'assets/vue/application/a.js')).not.toEqual([]);
    expect(await lint(statement, 'assets/vue/infrastructure/a.js')).toEqual([]);
}, 30000);

test.each(Object.entries(exceptions))('the exception of %s has a reason and is still needed', async (file, { reason, lifts }) => {
    expect(reason).toBeTruthy();
    expect(existsSync(new URL(file, root))).toBe(true);
    const unlisted = file.replace(/(\.\w+)$/, 'Unlisted$1');
    const found = await lint(readFileSync(new URL(file, root), 'utf8'), unlisted);

    expect(found.some((message) => message.message.includes(`from ${lifts}/`))).toBe(true);
    expect(await lint(readFileSync(new URL(file, root), 'utf8'), file)).toEqual([]);
}, 30000);

const returning = (count) => `{ ${Array.from({ length: count }, (_, index) => `m${index}: 1`).join(', ')} }`;
const shapes = [
    (members) => `export function useX() { return ${members}; }`,
    (members) => `export const useX = () => (${members});`,
    (members) => `export const useX = () => { return ${members}; };`,
];

test.each(['application', 'infrastructure', 'presentation/composables', 'admin', 'site'])('a composable of %s/ returns at most 10 members', async (folder) => {
    for (const shape of shapes) {
        expect(await lint(shape(returning(11)), `assets/vue/${folder}/a.js`)).toHaveLength(1);
        expect(await lint(shape(returning(10)), `assets/vue/${folder}/a.js`)).toEqual([]);
    }
}, 30000);

test.each(Object.entries(wideComposables))('the wide composable %s has a reason, is still needed and keeps the other rules', async (file, reason) => {
    expect(reason).toBeTruthy();
    expect(existsSync(new URL(file, root))).toBe(true);
    const code = readFileSync(new URL(file, root), 'utf8');
    const unlisted = file.replace(/(\.\w+)$/, 'Unlisted$1');

    expect((await lint(code, unlisted)).some((message) => message.message.includes('at most 10 members'))).toBe(true);
    expect(await lint(code, file)).toEqual([]);
    expect(await lint("import '../presentation/x.js';", file)).toHaveLength(1);
    expect(await lint("const a = {}; a.value = await api.get('/x');", file)).toHaveLength(1);
}, 30000);
