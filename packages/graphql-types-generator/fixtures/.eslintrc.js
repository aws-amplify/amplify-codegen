module.exports = {
  // These generated fixtures use decorators on enums, which the TypeScript 5 parser rejects.
  ignorePatterns: ['/angular.ts', '/output.ts'],
  rules: {
    'import/no-extraneous-dependencies': 'off'
  },
};
