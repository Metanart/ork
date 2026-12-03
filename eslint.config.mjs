import { defineConfig } from 'eslint/config'

import {
  eslintRecommendedConfig,
  ignoresConfig,
  importConfig,
  prettierConfig,
  simpleImportSortConfig,
  typescriptConfig,
  typescriptRecommendedConfig,
  typeTestsConfig,
  unusedImportsConfig
} from '@metanart/eslint-config'

export default defineConfig(
  ignoresConfig,
  eslintRecommendedConfig,
  typescriptRecommendedConfig,
  typescriptConfig,
  importConfig,
  unusedImportsConfig,
  typeTestsConfig,
  simpleImportSortConfig,
  prettierConfig
)
