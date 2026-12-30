import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

const networkGlobals = ['fetch', 'XMLHttpRequest'].map((name) => ({ name, message: 'Send requests through composables/useApi.js in the admin and site/api.js in the shop.' }));
const storageGlobals = ['localStorage', 'sessionStorage'].map((name) => ({ name, message: 'Browser storage is read and written by site/useCart.js only.' }));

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
            'no-restricted-syntax': ['error', {
                selector: "AssignmentExpression[left.property.name='value'][right.type='AwaitExpression'][right.argument.callee.property.name='get']",
                message: 'Load through useApi().load, which drops stale answers; never assign an awaited get() to .value.',
            }],
            'no-restricted-globals': ['error', ...networkGlobals, ...storageGlobals],
        },
    },
    {
        files: ['assets/vue/composables/useApi.js', 'assets/vue/site/api.js'],
        rules: { 'no-restricted-globals': ['error', ...storageGlobals] },
    },
    {
        files: ['assets/vue/site/**/*.{js,vue}', 'assets/vue/presentation/site/**/*.{js,vue}'],
        rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['**/useApi.js'], message: 'The shop sends its requests through site/api.js, never through the admin client.' }] }] },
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
