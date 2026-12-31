import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const networkGlobals = ['fetch', 'XMLHttpRequest'].map((name) => ({ name, message: 'Only infrastructure/ sends requests: go through useApi() in the admin and infrastructure/http.js in the shop.' }));
const storageGlobals = ['localStorage', 'sessionStorage'].map((name) => ({ name, message: 'Only infrastructure/ touches browser storage: go through infrastructure/storage.js.' }));

const awaitedGet = {
    selector: "AssignmentExpression[left.property.name='value'][right.type='AwaitExpression'][right.argument.callee.property.name='get']",
    message: 'Load through useApi().load, which drops stale answers; never assign an awaited get() to .value.',
};

const membersGuard = {
    selector: ":matches(FunctionDeclaration[id.name=/^use[A-Z]/] > BlockStatement > ReturnStatement, VariableDeclarator[id.name=/^use[A-Z]/] > ArrowFunctionExpression, VariableDeclarator[id.name=/^use[A-Z]/] > ArrowFunctionExpression > BlockStatement > ReturnStatement) > ObjectExpression[properties.length>10]",
    message: 'A use* composable returns at most 10 members: split it by concern.',
};

export const wideComposables = {};

const folder = (name) => ({ regex: `(^|/)${name}/`, message: `Nothing here imports from ${name}/ (see « Layers » in docs/guides/frontend.md).` });

const directions = {
    ...Object.fromEntries(['infrastructure', 'application', 'presentation', 'i18n', 'admin', 'site'].map((name) => [name, folder(name)])),
    outside: { regex: '^(?!\\./)', message: 'domain/ imports domain/ only.' },
    adminClient: { regex: '(^|/)(useApi|responseCache)\\.(js|ts)$', message: 'The shop sends its requests through infrastructure/http.js, never through the admin client.' },
};

const zones = {
    'assets/vue/domain': ['outside'],
    'assets/vue/infrastructure': ['application', 'presentation', 'i18n', 'admin', 'site'],
    'assets/vue/application': ['presentation', 'admin', 'site'],
    'assets/vue/i18n': ['infrastructure', 'application', 'presentation', 'admin', 'site'],
    'assets/vue/presentation': ['infrastructure'],
    'assets/vue/presentation/ui': ['infrastructure', 'admin', 'site'],
    'assets/vue/presentation/composables': ['infrastructure', 'admin', 'site'],
    'assets/vue/presentation/admin': ['infrastructure', 'site'],
    'assets/vue/presentation/site': ['infrastructure', 'admin', 'adminClient'],
};

function imports(names, guards = [membersGuard]) {
    const patterns = names.map((name) => directions[name]);

    return {
        'no-restricted-imports': ['error', { patterns }],
        'no-restricted-syntax': ['error', awaitedGet, ...guards, ...patterns.map(({ regex, message }) => ({
            selector: `ImportExpression[source.value=/${regex.replaceAll('/', '\\u002F')}/]`,
            message,
        }))],
    };
}

const zoneBlocks = Object.entries(zones).map(([zone, names]) => ({
    files: [`${zone}/**/*.{js,ts,vue}`],
    ignores: ['**/*.test.{js,ts}'],
    rules: imports(names),
}));

const zoneOf = (file) => Object.keys(zones).filter((name) => file.startsWith(`${name}/`)).sort((a, b) => b.length - a.length)[0];

const wideBlocks = Object.keys(wideComposables).map((file) => ({ files: [file], rules: imports(zones[zoneOf(file)], []) }));

const strictTypedRules = Object.assign({}, ...tseslint.configs.strictTypeChecked.map(({ name, rules }) => (name === 'typescript-eslint/eslint-recommended'
    ? Object.fromEntries(Object.entries(rules).filter(([, level]) => level !== 'off'))
    : rules)));

const doubleAssertion = {
    create: (context) => ({
        ':matches(TSAsExpression, TSTypeAssertion) > :matches(TSAsExpression, TSTypeAssertion)[typeAnnotation.type="TSUnknownKeyword"]': (node) => context.report({
            node,
            message: 'Never go through unknown to force a type: check the value with a guard (infrastructure/payloadGuards.ts) or fix the type.',
        }),
    }),
};

const inputLike = '^(input|select|textarea|Base(Select|MoneyField|Checkbox|Switch)|LocalizedField|RichTextField)$';
const indexKeyedRow = "VElement:has(> VStartTag:has(VAttribute[key.name.name='for']):has(VAttribute[key.argument.name='key'][value.expression.name=/^(index|i|idx)$/]))";

const typed = {
    plugins: { '@typescript-eslint': tseslint.plugin, app: { rules: { 'no-double-assertion': doubleAssertion } } },
    rules: {
            ...strictTypedRules,
            'app/no-double-assertion': 'error',
            'no-undef': 'off',
            'no-unused-vars': 'off',
            'no-redeclare': 'off',
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', ignoreRestSiblings: true }],
            '@typescript-eslint/ban-ts-comment': ['error', { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true, 'ts-check': false }],
            '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
            '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
            '@typescript-eslint/no-unnecessary-type-parameters': 'off',
    },
};

const typedProject = { project: './eslint.tsconfig.json', tsconfigRootDir: import.meta.dirname, extraFileExtensions: ['.vue'] };

export default [
    { ignores: ['public/**', 'var/**', 'vendor/**', 'e2e/playwright-report/**', 'e2e/test-results/**'] },
    js.configs.recommended,
    ...pluginVue.configs['flat/recommended'],
    {
        files: ['assets/**/*.{js,ts,vue}', 'vite.config.js'],
        languageOptions: { globals: { ...globals.browser, ...globals.node } },
        rules: {
            'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', ignoreRestSiblings: true }],
            'no-control-regex': 'off',
            'vue/multi-word-component-names': 'off',
            'vue/no-v-html': 'error',
            'vue/html-indent': 'off',
            'vue/html-self-closing': 'off',
            'vue/max-attributes-per-line': 'off',
            'vue/singleline-html-element-content-newline': 'off',
            'vue/multiline-html-element-content-newline': 'off',
            'vue/first-attribute-linebreak': 'off',
            'vue/html-closing-bracket-newline': 'off',
            'vue/html-closing-bracket-spacing': 'off',
            'vue/attributes-order': 'off',
            'vue/no-restricted-syntax': ['error', {
                selector: `${indexKeyedRow}:matches([rawName=/${inputLike}/], :has(VElement[rawName=/${inputLike}/]))`,
                message: 'A row that holds inputs needs a stable :key, never its v-for index: removing a middle row would leave the typed text on the wrong row.',
            }],
            'no-restricted-syntax': ['error', awaitedGet],
            'no-restricted-globals': ['error', { globals: [...networkGlobals, ...storageGlobals], checkGlobalObject: true }],
        },
    },
    {
        files: ['assets/**/*.ts'],
        languageOptions: { parser: tseslint.parser, parserOptions: typedProject },
        ...typed,
    },
    {
        files: ['assets/vue/presentation/{ui,admin}/**/*.vue'],
        languageOptions: { parserOptions: { parser: { ts: tseslint.parser }, ...typedProject } },
        plugins: typed.plugins,
        rules: { ...typed.rules, 'vue/define-props-declaration': 'error', 'vue/require-typed-ref': 'error' },
    },
    ...zoneBlocks,
    ...wideBlocks,
    {
        files: ['assets/vue/infrastructure/**/*.{js,ts}'],
        rules: { 'no-restricted-globals': 'off' },
    },
    {
        files: ['assets/**/*.test.{js,ts}'],
        rules: { 'vue/one-component-per-file': 'off', 'no-restricted-globals': 'off' },
    },
    {
        files: ['e2e/**/*.js'],
        languageOptions: { globals: { ...globals.node, ...globals.browser } },
        rules: {
            'no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
            'no-empty-pattern': ['error', { allowObjectPatternsAsParameters: true }],
        },
    },
];
