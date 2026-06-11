/** @type {import('jest-expo').JestPreset} */
module.exports = {
  preset: 'jest-expo',

  // Transform everything except node_modules that are pre-compiled CommonJS
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)',
  ],

  // Resolve @/* path aliases (matches tsconfig paths)
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },

  // Test file locations
  testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],

  // Collect coverage from source (not tests, not node_modules)
  collectCoverageFrom: [
    'lib/**/*.{ts,tsx}',
    'hooks/**/*.{ts,tsx}',
    '!lib/supabase.ts',
    '!lib/notifications.ts',
    '!**/*.d.ts',
  ],

  coverageThreshold: {
    './lib/scoring.ts': { lines: 100, functions: 100, branches: 100, statements: 100 },
  },
};
