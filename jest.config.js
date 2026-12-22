// Jest 29 treats coverage settings as global options in a multi-project run.
const coverageThreshold = {};
const projects = ['appsync-modelgen-plugin', 'graphql-docs-generator', 'graphql-types-generator'].map(name => {
  const rootDir = `${__dirname}/packages/${name}`;
  const { collectCoverage, coverageReporters, coverageThreshold: thresholds, ...project } = require(`./packages/${name}/package.json`).jest;
  coverageThreshold[`${rootDir}/`] = thresholds.global;
  // Match the AppSync package's TypeScript-only coverage scope for its generated validator.
  if (name === 'appsync-modelgen-plugin') {
    project.coveragePathIgnorePatterns = ['/node_modules/', '<rootDir>/src/validate-cjs\\.js$'];
  }
  return { rootDir, ...project };
});

module.exports = {
  preset: 'ts-jest',
  bail: false,
  verbose: true,
  testRunner: 'jest-circus/runner',
  testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],
  testPathIgnorePatterns: [
    '**/*.d.ts',
    '**/__e2e__/',
    '**/__integration__/'
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'core', 'node'],
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageThreshold,
  projects,
};
