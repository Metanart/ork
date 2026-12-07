import { defineConfig } from 'eslint/config'

import {
  eslintRecommendedConfig,
  ignoresConfig,
  importConfig,
  prettierConfig,
  simpleImportSortConfig,
  testOnlyImportsConfig,
  typescriptConfig,
  typescriptRecommendedConfig,
  typeTestsConfig,
  unusedImportsConfig
} from '@metanart/eslint-config'

export default defineConfig(
  ignoresConfig,
  { ignores: ['**/.mastra/**'] },
  eslintRecommendedConfig,
  typescriptRecommendedConfig,
  typescriptConfig,
  importConfig,
  testOnlyImportsConfig,
  unusedImportsConfig,
  typeTestsConfig,
  simpleImportSortConfig,
  prettierConfig
)
