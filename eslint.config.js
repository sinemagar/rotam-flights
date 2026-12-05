const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    // case-kit is the provided mock service; it is kept verbatim.
    ignores: ['dist/*', '.expo/*', 'coverage/*', 'case-kit/*'],
  },
  {
    // UI code reaches the network only through feature hooks. This keeps HTTP
    // calls out of components and screens by construction, not by convention.
    files: ['src/app/**', 'src/screens/**', 'src/components/**'],
    ignores: ['**/*.test.*'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Call the API through a feature hook, not from UI code.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/api/http-client', '@/api/flights-api'],
              message: 'UI code must not call the API directly; use a feature hook.',
            },
          ],
        },
      ],
    },
  },
]);
