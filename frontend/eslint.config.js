import js from '@eslint/js';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
    {
        ignores: ['dist/**', 'dist-android/**', 'android/**', 'node_modules/**', 'coverage/**'],
    },

    js.configs.recommended,

    ...vue.configs['flat/recommended'],

    {
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },

        rules: {
            'vue/multi-word-component-names': 'off',
            'vue/require-default-prop': 'off',
            'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
        },
    },

    eslintConfigPrettier,
];
