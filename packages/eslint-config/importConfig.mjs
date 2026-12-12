import importPlugin from 'eslint-plugin-import'

export const importConfig = {
  name: 'import',
  plugins: { import: importPlugin },
  settings: {
    'import/extensions': ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'],
    'import/resolver': {
      typescript: {
        project: ['./packages/*/tsconfig.json', './modules/*/tsconfig.json']
      }
    }
  },
  rules: {
    'import/no-duplicates': 'error',
    'import/newline-after-import': 'error',
    'import/no-cycle': ['error', { ignoreExternal: true }]
  }
}

const testOnlyFiles = [
  '**/*.test.ts',
  '**/*.test-d.ts',
  '**/*.test.tsx',
  '**/*.stories.tsx',
  '**/src/test-runtime/**',
  '**/test/**'
]

export const testOnlyImportsConfig = {
  name: 'import/test-only-imports',
  files: ['**/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
  ignores: testOnlyFiles,
  rules: {
    'import/no-restricted-paths': [
      'error',
      {
        zones: [
          {
            target: '.',
            from: testOnlyFiles,
            message: 'Package sources may not import test-only code.'
          }
        ]
      }
    ]
  }
}
