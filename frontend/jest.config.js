/** @type {import('jest').Config} */
export default {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  
  // Module file extensions
  moduleFileExtensions: [
    'js',
    'jsx',
    'ts',
    'tsx',
    'vue',
    'json'
  ],

  // Transform files
  transform: {
    '^.+\\.ts$': 'ts-jest',
    '^.+\\.tsx$': 'ts-jest',
    '^.+\\.vue$': '@vue/vue3-jest',
    '^.+\\.(js|jsx|mjs)$': 'babel-jest'
  },

  // Module name mapping (match tsconfig paths and handle static assets)
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/components/(.*)$': '<rootDir>/src/components/$1',
    '^@/stores/(.*)$': '<rootDir>/src/stores/$1',
    '^@/types/(.*)$': '<rootDir>/src/types/$1',
    '^@/services/(.*)$': '<rootDir>/src/services/$1',
    '^@/composables/(.*)$': '<rootDir>/src/composables/$1',
    '^@/utils/(.*)$': '<rootDir>/src/utils/$1',
    'nanostores': '<rootDir>/tests/__mocks__/nanostores.js',
    'monaco-editor': '<rootDir>/tests/__mocks__/monaco-editor.js',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|eot|otf|webp|svg|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$': '<rootDir>/tests/__mocks__/fileMock.js'
  },

  // Test match patterns
  testMatch: [
    '<rootDir>/tests/**/*.test.ts',
    '<rootDir>/tests/**/*.spec.ts',
    '<rootDir>/tests/**/*.test.vue',
    '<rootDir>/src/**/__tests__/*.test.ts'
  ],

  // Test path ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/'
  ],

  // Transform ignore patterns - allow transforming ES modules we use
  transformIgnorePatterns: [
    'node_modules/(?!(nanostores|@nanostores)/)'
  ],

  // Module path ignore patterns
  modulePathIgnorePatterns: [
    '<rootDir>/dist/'
  ],

  // Setup files
  setupFilesAfterEnv: [
    '<rootDir>/tests/setup.ts'
  ],

  // Coverage configuration
  collectCoverage: false,
  collectCoverageFrom: [
    'src/**/*.{js,ts,vue}',
    '!src/**/*.d.ts',
    '!src/main.ts',
    '!src/vite-env.d.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: [
    'text',
    'lcov',
    'html',
    'json-summary'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },

  // Global test configuration
  globals: {
    'ts-jest': {
      tsconfig: './tsconfig.json',
      isolatedModules: true
    },
    '__VUE_OPTIONS_API__': false,
    '__VUE_PROD_DEVTOOLS__': false
  },

  // Clear mocks between tests
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,

  // Verbose output for debugging
  verbose: true,

  // Test timeout
  testTimeout: 10000,


  // Jest extensions for Vue 3
  testEnvironmentOptions: {
    customExportConditions: ['node', 'node-addons']
  }
}