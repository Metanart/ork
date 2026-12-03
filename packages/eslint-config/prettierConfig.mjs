import eslintConfigPrettier from 'eslint-config-prettier'
import eslintPluginPrettier from 'eslint-plugin-prettier'

export const prettierConfig = {
  plugins: { prettier: eslintPluginPrettier },
  rules: {
    'prettier/prettier': 'error',
    ...eslintConfigPrettier.rules
  }
}
