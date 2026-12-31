import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { expect, test, vi } from 'vitest';
import { wideComposables } from '../eslint.config.js';

vi.setConfig({ testTimeout: 30_000 });

const root = new URL('..', import.meta.url);
const eslint = new ESLint({ cwd: fileURLToPath(root) });
const RULES = ['no-restricted-imports', 'no-restricted-syntax', 'no-restricted-globals', 'vue/no-restricted-syntax', 'vue/no-v-html'];

async function lint(code: string, filePath: string) {
    const [result] = await eslint.lintText(code, { filePath });

    return (result?.messages ?? []).filter((message) => RULES.includes(message.ruleId ?? ''));
}

const script = (statement: string, filePath: string) => (filePath.endsWith('.vue') ? `<script setup lang="ts">\n${statement}\n</script>\n` : `${statement}\n`);
const refused = async (specifier: string, filePath: string) => {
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
    ['assets/vue/presentation/ui/Notice.vue', '../../infrastructure/x.js'],
    ['assets/vue/presentation/composables/a.js', '../../infrastructure/x.js'],
    ['assets/vue/presentation/ui/Notice.vue', '../admin/x.js'],
    ['assets/vue/presentation/ui/Notice.vue', '../../site/x.js'],
    ['assets/vue/presentation/site/pages/CartPage.vue', '../../admin/AdminShell.vue'],
    ['assets/vue/presentation/site/pages/CartPage.vue', '../../../admin/x.js'],
    ['assets/vue/presentation/admin/pages/NotFoundPage.vue', '../../site/ShopApp.vue'],
    ['assets/vue/presentation/admin/pages/NotFoundPage.vue', '../../../site/x.js'],
    ['assets/vue/presentation/site/a.js', '../../infrastructure/useApi.js'],
])('%s never imports %s', async (filePath, specifier) => {
    expect(await refused(specifier, filePath)).not.toContain(false);
}, 30000);

test.each([
    ['assets/vue/domain/a.js', './x.js'],
    ['assets/vue/infrastructure/a.js', '../domain/x.js'],
    ['assets/vue/application/a.js', '../infrastructure/x.js'],
    ['assets/vue/presentation/admin/pages/NotFoundPage.vue', '../../../application/x.js'],
    ['assets/vue/i18n/a.js', '../domain/x.js'],
])('%s imports %s', async (filePath, specifier) => {
    expect(await refused(specifier, filePath)).not.toContain(true);
}, 30000);

test('assets/vue/ holds the folders of the layers and nothing else, which no import rule would cover', () => {
    const found = readdirSync(new URL('assets/vue/', root), { withFileTypes: true }).filter((entry) => entry.name !== '.DS_Store');

    expect(found.map((entry) => `${entry.name}${entry.isDirectory() ? '/' : ''}`).sort()).toEqual(['application/', 'domain/', 'i18n/', 'infrastructure/', 'presentation/']);
});

test('the rules on awaited get(), index keys and v-html hold next to the import rules', async () => {
    const template = '<template>\n<div v-html="x" />\n<div v-for="(row, index) in rows" :key="index"><input></div>\n</template>\n';
    const code = `<script setup lang="ts">\nconst a = ref(); a.value = await api.get('/x');\n</script>\n${template}`;

    for (const filePath of ['assets/vue/presentation/admin/pages/NotFoundPage.vue', 'assets/vue/presentation/site/pages/CartPage.vue', 'assets/vue/presentation/ui/Notice.vue']) {
        expect((await lint(code, filePath)).map((message) => message.ruleId).sort()).toEqual(['no-restricted-syntax', 'vue/no-restricted-syntax', 'vue/no-v-html']);
    }
}, 30000);

test.each(['window.localStorage.clear();', 'sessionStorage.clear();', "window.fetch('/');", 'new XMLHttpRequest();'])('only infrastructure/ runs %s', async (statement) => {
    expect(await lint(statement, 'assets/vue/application/a.js')).not.toEqual([]);
    expect(await lint(statement, 'assets/vue/infrastructure/a.js')).toEqual([]);
}, 30000);

const returning = (count: number) => `{ ${Array.from({ length: count }, (_, index) => `m${index}: 1`).join(', ')} }`;
const shapes = [
    (members: string) => `export function useX() { return ${members}; }`,
    (members: string) => `export const useX = () => (${members});`,
    (members: string) => `export const useX = () => { return ${members}; };`,
];

test.each(['application', 'infrastructure', 'presentation/composables', 'presentation/admin', 'presentation/site'])('a composable of %s/ returns at most 10 members', async (folder) => {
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

const TYPED = 'assets/vue/application/useLoad.ts';
const messagesOf = async (code: string, filePath: string) => ((await eslint.lintText(code, { filePath })).at(0)?.messages ?? []).map((message) => message.ruleId);

test.each([
    ['export const a = (b: any) => b;', '@typescript-eslint/no-explicit-any'],
    ['export const a = (b?: string) => b!;', '@typescript-eslint/no-non-null-assertion'],
    ['export const a = (b: string) => b as unknown as number;', 'app/no-double-assertion'],
    ['// @ts-ignore\nexport const a = 1;', '@typescript-eslint/ban-ts-comment'],
    ['// @ts-expect-error a reason long enough\nexport const a = 1;', '@typescript-eslint/ban-ts-comment'],
    ['// @ts-nocheck\nexport const a = 1;', '@typescript-eslint/ban-ts-comment'],
    ['const a = 1;\nexport {};', '@typescript-eslint/no-unused-vars'],
    ['export const a = () => fetch(\'/a\');', 'no-restricted-globals'],
    ['export const a = () => localStorage.length;', 'no-restricted-globals'],
    ['export async function a(b: { value: string }, api: { get: () => Promise<string> }) { b.value = await api.get(); }', 'no-restricted-syntax'],
    ['export function useA() { return { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 10, k: 11 }; }', 'no-restricted-syntax'],
])('refuses %s in TypeScript', async (code, rule) => {
    expect(await messagesOf(`${code}\n`, TYPED)).toContain(rule);
    const component = `<script setup lang="ts">\n${code.replaceAll('export {};', '').replaceAll('export ', '')}\n</script>\n`;
    for (const file of ['ui/Notice.vue', 'admin/pages/NotFoundPage.vue', 'site/pages/CartPage.vue', 'auth/LoginPage.vue']) expect(await messagesOf(component, `assets/vue/presentation/${file}`)).toContain(rule);
});

test.each([
    ['assets/vue/domain/cents.ts', '../infrastructure/storage.ts'],
    ['assets/vue/infrastructure/storage.ts', '../application/useLoad.ts'],
    ['assets/vue/application/useLoad.ts', '../presentation/composables/carousel.ts'],
    ['assets/vue/i18n/plural.ts', '../application/useLoad.ts'],
    ['assets/vue/presentation/composables/carousel.ts', '../../infrastructure/storage.ts'],
])('%s does not import %s', async (filePath, specifier) => {
    expect(await messagesOf(`export * from '${specifier}';\n`, filePath)).toContain('no-restricted-imports');
});

test('the shop does not import the admin client by its TypeScript name', async () => {
    expect(await refused('../../infrastructure/useApi.ts', 'assets/vue/presentation/site/pages/CartPage.vue')).not.toContain(false);
});

test.each(['ui/Notice.vue', 'admin/pages/NotFoundPage.vue', 'site/pages/CartPage.vue', 'auth/LoginPage.vue'])('%s declares its props as types and types its refs', async (file) => {
    const messages = await messagesOf('<script setup lang="ts">\nimport { ref } from \'vue\';\ndefineProps({ a: String });\nref(null);\n</script>\n', `assets/vue/presentation/${file}`);
    expect(messages).toContain('vue/define-props-declaration');
    expect(messages).toContain('vue/require-typed-ref');
});
