export const typescriptConfig = {
  name: 'typescript/ork',
  files: ['**/*.{ts,mts,cts}'],
  rules: {
    '@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }]
  }
}

export const typeTestsConfig = {
  name: 'typescript/type-tests',
  files: ['**/*.test-d.ts'],
  rules: {
    '@typescript-eslint/ban-ts-comment': ['error', { 'ts-expect-error': false }],
    'unused-imports/no-unused-vars': 'off'
  }
}
