import { join } from 'node:path'
import { Mastra } from '@mastra/core'
import { MastraCompositeStore, type RetentionConfig } from '@mastra/core/storage'
import { DuckDBConnection, ObservabilityStorageDuckDB } from '@mastra/duckdb'
import { LibSQLStore } from '@mastra/libsql'
import { MastraStorageExporter, Observability, SensitiveDataFilter } from '@mastra/observability'

import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets,
  buildPipelinePresetsFromConfig
} from '@metanart/agent-pipeline-builder'

import { createAgentsFromPresets } from '@/agents'
import {
  dataDirectory,
  readGithubSettings,
  repositoryDirectory,
  workspaceDirectory,
  worktreesDirectory
} from '@/config'
import { fetchGithubIssue, fetchOpenGithubIssues } from '@/github'
import { pruneStorageAtStart } from '@/storage'
import { createPipelineWorkflows } from '@/workflows'

import agentPipelineBuilderConfig from '../../agent-pipeline-builder.config.js'

const STORAGE_RETENTION: RetentionConfig = {
  observability: {
    spans: { maxAge: '30d' },
    metrics: { maxAge: '30d' },
    logs: { maxAge: '30d' },
    scores: { maxAge: '30d' },
    feedback: { maxAge: '30d' }
  },
  workflows: {
    workflowSnapshot: { maxAge: '30d' },
    runOwnership: { maxAge: '30d' }
  }
}

const githubSettings = readGithubSettings(process.env)
const agentPresetByName = buildAgentPresetsFromConfig(agentPipelineBuilderConfig)
const documentKindPresetByKind = buildDocumentKindPresets(
  agentPipelineBuilderConfig.documentKindForms
)
const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

const observabilityConnection = new DuckDBConnection({
  path: join(dataDirectory, 'observability.duckdb')
})

const storage = new MastraCompositeStore({
  id: 'agent-pipeline-storage',
  default: new LibSQLStore({
    id: 'agent-pipeline-libsql',
    url: `file:${join(dataDirectory, 'mastra.db')}`
  }),
  domains: {
    observability: new ObservabilityStorageDuckDB({ db: observabilityConnection })
  },
  retention: STORAGE_RETENTION
})

export const mastra = new Mastra({
  storage,
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'agent-pipeline',
        exporters: [new MastraStorageExporter()],
        spanOutputProcessors: [new SensitiveDataFilter()],
        logging: { level: 'info' }
      }
    }
  }),
  agents: agentByName,
  workflows: createPipelineWorkflows({
    pipelinePresetByName: buildPipelinePresetsFromConfig(agentPipelineBuilderConfig),
    agentByName,
    agentPresetByName,
    documentKindPresetByKind,
    tasksDirectory: workspaceDirectory,
    worktreeSettings:
      repositoryDirectory === undefined ? undefined : { repositoryDirectory, worktreesDirectory },
    issueSource: {
      openIssues: await fetchOpenGithubIssues(githubSettings),
      readIssue: (issueNumber) => fetchGithubIssue({ ...githubSettings, issueNumber })
    }
  })
})

void pruneStorageAtStart({ storage, logger: mastra.getLogger() })
