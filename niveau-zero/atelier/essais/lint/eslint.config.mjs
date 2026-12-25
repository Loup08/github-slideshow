import globals from 'globals';
export default [{ files:['**/*.js'], languageOptions:{ ecmaVersion:2024, sourceType:'module', globals:globals.browser }, rules:{ 'no-undef':'error','no-const-assign':'error','no-dupe-keys':'error','no-func-assign':'error','no-import-assign':'error','no-unreachable':'error','no-dupe-args':'error' } }];
