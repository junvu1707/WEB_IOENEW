import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'app/**/*', 'public/**/*', 'node_modules/**/*', 'server.js', 'firestore.rules.test.ts']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
