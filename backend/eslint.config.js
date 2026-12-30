import js from '@eslint/js';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['dist', 'target'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ['src/**/*.ts'],
    rules: { 'no-console': 'error' },
  },
  // Tests read many different answers from the server.
  { files: ['test/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
);
