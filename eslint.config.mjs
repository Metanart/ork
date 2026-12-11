import { defineConfig } from 'eslint/config'
import boundariesPlugin from 'eslint-plugin-boundaries'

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

const AGENT_PIPELINE_SOURCE = 'packages/agent-pipeline/src'

const AGENT_PIPELINE_DOMAIN_IMPORTS = {
  agents: ['processors', 'rules', 'workspaces', 'contracts', 'config'],
  processors: ['contracts'],
  rules: [],
  workspaces: [],
  tasks: [],
  contracts: [],
  github: [],
  config: [],
  worktrees: [],
  pipelines: ['agents', 'tasks', 'worktrees'],
  rounds: ['agents', 'tasks', 'worktrees'],
  workflows: ['pipelines'],
  'test-fixtures': ['agents', 'pipelines', 'rounds', 'tasks', 'worktrees']
}

function createPublicApiSelector(domains) {
  return {
    to: { element: { types: domains, fileInternalPath: 'public-api.ts' } },
    dependency: { source: '@/*' }
  }
}

const agentPipelineBoundariesConfig = {
  name: 'agent-pipeline/boundaries',
  files: [`${AGENT_PIPELINE_SOURCE}/**/*.ts`],
  plugins: { boundaries: boundariesPlugin },
  settings: {
    'boundaries/include': [`${AGENT_PIPELINE_SOURCE}/**/*.ts`],
    'boundaries/elements': Object.keys(AGENT_PIPELINE_DOMAIN_IMPORTS).map((domain) => ({
      type: domain,
      pattern: `${AGENT_PIPELINE_SOURCE}/${domain}`
    })),
    'boundaries/files': [
      { pattern: `${AGENT_PIPELINE_SOURCE}/mastra/index.ts`, category: 'app' },
      { pattern: '**/*.test.ts', category: 'test' }
    ]
  },
  rules: {
    'boundaries/no-unknown-files': 'error',
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        message:
          'Import another domain only through its public-api.ts with an alias such as @/rules. Allowed domains: see AGENT_PIPELINE_DOMAIN_IMPORTS in eslint.config.mjs.',
        policies: [
          {
            from: { file: { categories: 'app' } },
            allow: createPublicApiSelector(['agents', 'config', 'github', 'workflows'])
          },
          ...Object.entries(AGENT_PIPELINE_DOMAIN_IMPORTS).map(([domain, importedDomains]) => ({
            from: { element: { type: domain } },
            allow: createPublicApiSelector(importedDomains)
          })),
          {
            from: { file: { categories: 'test' } },
            allow: createPublicApiSelector(Object.keys(AGENT_PIPELINE_DOMAIN_IMPORTS))
          }
        ]
      }
    ]
  }
}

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
  agentPipelineBoundariesConfig,
  prettierConfig
)
