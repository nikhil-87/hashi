/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  moduleNameMapper: {
    '^@hashi/shared-types$':
      '<rootDir>/../../../packages/shared-types/src/index.ts',
    '^@hashi/scoring-core$':
      '<rootDir>/../../../packages/scoring-core/src/index.ts',
    // Allow ESM-style .js extensions in the shared packages' relative imports.
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      { tsconfig: '<rootDir>/../tsconfig.json', diagnostics: false },
    ],
  },
  transformIgnorePatterns: ['/node_modules/(?!(@hashi)/)'],
};
