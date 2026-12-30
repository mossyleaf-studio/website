import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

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

export const wideComposables = {
    'assets/vue/site/useCart.js': 'the lines, pricing and notices of the cart, split in #100',
};

const folder = (name) => ({ regex: `(^|/)${name}/`, message: `Nothing here imports from ${name}/ (see « Layers » in docs/guides/frontend.md).` });

const directions = {
    ...Object.fromEntries(['infrastructure', 'application', 'presentation', 'i18n', 'admin', 'site'].map((name) => [name, folder(name)])),
    outside: { regex: '^(?!\\./)', message: 'domain/ imports domain/ only.' },
    adminClient: { regex: '(^|/)(useApi|responseCache)\\.js$', message: 'The shop sends its requests through infrastructure/http.js, never through the admin client.' },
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
    'assets/vue/admin': ['presentation', 'site'],
    'assets/vue/site': ['presentation', 'admin', 'adminClient'],
};

const requests = (until) => ({ lifts: 'infrastructure', reason: `Sends its requests itself until ${until}.` });

export const exceptions = {
    'assets/vue/presentation/admin/components/layout/AccountMenu.vue': { lifts: 'infrastructure', reason: 'Reads the session the server embedded in the page: a composable would only forward the call.' },
    'assets/vue/presentation/site/components/orders/CheckoutForm.vue': requests('#100'),
    'assets/vue/presentation/site/components/contact/ContactForm.vue': requests('#101'),
    'assets/vue/presentation/site/pages/CartPage.vue': requests('#100'),
    'assets/vue/presentation/site/pages/CheckoutPage.vue': requests('#100'),
    'assets/vue/presentation/site/pages/OrderPage.vue': requests('#101'),
    'assets/vue/admin/router.js': { lifts: 'presentation', reason: 'The router names the page of each route.' },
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
    files: [`${zone}/**/*.{js,vue}`],
    ignores: ['**/*.test.js'],
    rules: imports(names),
}));

const zoneOf = (file) => Object.keys(zones).filter((name) => file.startsWith(`${name}/`)).sort((a, b) => b.length - a.length)[0];

const exceptionBlocks = Object.entries(exceptions).map(([file, { lifts }]) => ({ files: [file], rules: imports(zones[zoneOf(file)].filter((name) => name !== lifts)) }));

const wideBlocks = Object.keys(wideComposables).map((file) => ({ files: [file], rules: imports(zones[zoneOf(file)], []) }));

const inputLike = '^(input|select|textarea|Base(Select|MoneyField|Checkbox|Switch)|LocalizedField|RichTextField)$';
const indexKeyedRow = "VElement:has(> VStartTag:has(VAttribute[key.name.name='for']):has(VAttribute[key.argument.name='key'][value.expression.name=/^(index|i|idx)$/]))";

export default [
    { ignores: ['public/**', 'var/**', 'vendor/**', 'e2e/playwright-report/**', 'e2e/test-results/**'] },
    js.configs.recommended,
    ...pluginVue.configs['flat/recommended'],
    {
        files: ['assets/**/*.{js,vue}', 'vite.config.js'],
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
    ...zoneBlocks,
    ...exceptionBlocks,
    ...wideBlocks,
    {
        files: ['assets/vue/infrastructure/**/*.js'],
        rules: { 'no-restricted-globals': 'off' },
    },
    {
        files: ['assets/**/*.test.js'],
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
