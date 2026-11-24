// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from 'eslint-plugin-storybook'

import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores([
    '**/*.d.{ts,mts,cts}',
    'node_modules/**',
    'build/**',
    'dist/**',
    'coverage/**',
    '.react-router/**',
    '.wrangler/**',
    '.mf/**',
    '.agents/**',
    // 외부 skill 원본은 동기화 시 덮어써지므로 앱 lint 대상에서 제외한다. (#40)
    '.claude/skills/impeccable/scripts/**',
    '.serena/**',
    '.idea/**',
  ]),
  {
    files: ['**/*.{js,jsx,cjs,mjs,ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    files: ['app/**/*.{js,jsx,ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'max-depth': ['error', 2],
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'return' },
        { blankLine: 'always', prev: '*', next: 'if' },
        { blankLine: 'always', prev: 'function', next: '*' },
        { blankLine: 'always', prev: '*', next: 'function' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSInterfaceDeclaration',
          message: 'Use type instead of interface.',
        },
        {
          selector: 'ConditionalExpression',
          message: 'Use if instead of ternary.',
        },
        {
          selector: 'SwitchStatement',
          message:
            'Use object maps, strategy functions, or explicit if guards instead of switch.',
        },
        {
          selector: 'IfStatement[alternate]',
          message: 'Avoid else. Prefer guard clauses and early returns.',
        },
        {
          selector:
            'CallExpression[callee.type="FunctionExpression"], CallExpression[callee.type="ArrowFunctionExpression"]',
          message:
            'Avoid IIFE. Extract a named function or module-level helper.',
        },
      ],
      'no-shadow': 'off',
      '@typescript-eslint/no-shadow': [
        'error',
        { builtinGlobals: true, hoist: 'all', allow: [] },
      ],
    },
  },
  prettier,
  ...storybook.configs['flat/recommended'],
])
