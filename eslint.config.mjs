import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import hooks from 'eslint-plugin-react-hooks';
export default [
 {ignores:['node_modules/**','dist/**','.expo/**','third_party/**','**/*.generated.ts','test-results/**']},
 {files:['src/**/*.{ts,tsx}','scripts/**/*.mjs','*.{js,mjs}'],plugins:{'@typescript-eslint':tsPlugin,'react-hooks':hooks},linterOptions:{reportUnusedDisableDirectives:'off'},languageOptions:{parser:tsParser,parserOptions:{ecmaFeatures:{jsx:true}},ecmaVersion:'latest',sourceType:'module'},
  rules:{'no-unreachable':'error','no-constant-binary-expression':'error','no-dupe-args':'error','no-dupe-keys':'error','no-duplicate-case':'error','valid-typeof':'error','constructor-super':'error','no-unsafe-finally':'error','no-unexpected-multiline':'error'}}
];
