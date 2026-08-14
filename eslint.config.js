const playwright = require('eslint-plugin-playwright');

module.exports = [
  {
    ignores: ['node_modules/**', 'reports/**', 'allure-report/**', 'allure-results/**', 'screenshots/**', 'test-results/**'],
  },
  {
    files: ['tests/**/*.js'],
    plugins: { playwright },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'readonly',
        process: 'readonly',
        console: 'readonly',
        __dirname: 'readonly',
      },
    },
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // This project runs on Cucumber.js, not Playwright's own test runner,
      // so `expect()` calls are never inside a Playwright test() block —
      // that's correct usage here, not a standalone-expect violation.
      'playwright/no-standalone-expect': 'off',
      'playwright/no-wait-for-timeout': 'warn',
      // networkidle is used deliberately as a fallback wait after
      // navigation when no specific element is available to assert on.
      'playwright/no-networkidle': 'warn',
      'playwright/no-page-pause': 'error',
      'no-unused-vars': 'warn',
    },
  },
];
