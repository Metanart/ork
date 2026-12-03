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
} from '@ork/eslint-config'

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
