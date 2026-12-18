// The root Jest config only discovers package projects.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/check-immutable.test.js'],
};
