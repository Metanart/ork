import simpleImportSort from 'eslint-plugin-simple-import-sort'

const GROUPS = [
  ['^\\u0000'],
  ['^[a-zA-Z]', '^@?[a-zA-Z]'],
  ['^@metanart'],
  ['^@/'],
  ['^@'],
  ['^\\.\\.(?!/?$)', '^\\.\\./?$'],
  ['^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
  ['^./enums'],
  ['^./types']
]

export const simpleImportSortConfig = {
  name: 'simple-import-sort',
  files: ['**/*.{ts,mts,cts,js,mjs,cjs}'],
  plugins: { 'simple-import-sort': simpleImportSort },
  rules: {
    'simple-import-sort/exports': 'error',
    'simple-import-sort/imports': ['error', { groups: GROUPS }]
  }
}
