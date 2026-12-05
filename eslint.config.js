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
]);
