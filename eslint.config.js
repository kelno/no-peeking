import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'

const SERVER_FILES = ['src/**/*.{js,ts}']
const BROWSER_FILES = ['src/static/**/*.js']

export default defineConfig(
  globalIgnores([
    'built/',
    'src/static/libraries/',
    'src/static/js/vendor/',
    'chart/',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      // The name rules match emoji, and their escapes say which characters each class holds
      'no-misleading-character-class': ['error', { allowEscape: true }],
    },
  },
  {
    files: ['*.js', '*.cjs', 'scripts/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // The server, which tsc compiles: rules that need the types too
    files: SERVER_FILES,
    ignores: BROWSER_FILES,
    languageOptions: {
      globals: { ...globals.node, _CC: 'readonly' },
      parserOptions: { projectService: true },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      // Express takes async routes and middlewares, and src/asyncRouteErrors.js passes their rejections on
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { arguments: false } },
      ],
    },
  },
  {
    // The browser's scripts, served as they are
    files: BROWSER_FILES,
    languageOptions: { globals: globals.browser, sourceType: 'script' },
  },
)
