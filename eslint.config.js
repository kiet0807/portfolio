import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist/', 'private/', '.vercel/', '.claude/', '.impeccable/', 'public/']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    files: ['src/**/*.tsx'],
    extends: [reactRefresh.configs.vite],
  },
  {
    files: ['{scripts,server,api}/**/*.{js,mjs}', '*.config.{js,ts}', 'src/test/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // These browser globals are used inside Puppeteer's page.evaluate callbacks.
    files: ['scripts/cv.mjs'],
    languageOptions: { globals: { document: 'readonly', Image: 'readonly' } },
  },
]);
