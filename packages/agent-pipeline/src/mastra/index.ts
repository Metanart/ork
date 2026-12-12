import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { Mastra } from '@mastra/core'
import { MastraCompositeStore } from '@mastra/core/storage'
import { DuckDBConnection, ObservabilityStorageDuckDB } from '@mastra/duckdb'
import { LibSQLStore } from '@mastra/libsql'
import { PinoLogger } from '@mastra/loggers'
import { FileTransport } from '@mastra/loggers/file'
import { MastraStorageExporter, Observability, SensitiveDataFilter } from '@mastra/observability'

import {
  buildAgentPresetsFromConfig,
  buildDocumentKindPresets,
  buildPipelinePresetsFromConfig
} from '@metanart/agent-pipeline-builder'

import { createAgentsFromPresets } from '@/agents'
import {
  dataDirectory,
  repositoryDirectory,
  workspaceDirectory,
  worktreesDirectory
} from '@/config'
import { createPipelineWorkflows } from '@/workflows'

import agentPipelineBuilderConfig from '../../agent-pipeline-builder.config.js'

const agentPresetByName = buildAgentPresetsFromConfig(agentPipelineBuilderConfig)
const documentKindPresetByKind = buildDocumentKindPresets(
  agentPipelineBuilderConfig.documentKindForms
)
const agentByName = createAgentsFromPresets({ agentPresetByName, documentKindPresetByKind })

const observabilityConnection = new DuckDBConnection({
  path: join(dataDirectory, 'observability.duckdb')
})

const logFile = join(dataDirectory, 'mastra.log')

appendFileSync(logFile, '')

export const mastra = new Mastra({
  storage: new MastraCompositeStore({
    id: 'agent-pipeline-storage',
    default: new LibSQLStore({
      id: 'agent-pipeline-libsql',
      url: `file:${join(dataDirectory, 'mastra.db')}`
    }),
    domains: {
      observability: new ObservabilityStorageDuckDB({ db: observabilityConnection })
    }
  }),
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'agent-pipeline',
        exporters: [new MastraStorageExporter()],
        spanOutputProcessors: [new SensitiveDataFilter()]
      }
    }
  }),
  logger: new PinoLogger({
    name: 'agent-pipeline',
    level: 'info',
    transports: { file: new FileTransport({ path: logFile }) }
  }),
  agents: agentByName,
  workflows: createPipelineWorkflows({
    pipelinePresetByName: buildPipelinePresetsFromConfig(agentPipelineBuilderConfig),
    agentByName,
    agentPresetByName,
    documentKindPresetByKind,
    tasksDirectory: workspaceDirectory,
    worktreeSettings:
      repositoryDirectory === undefined ? undefined : { repositoryDirectory, worktreesDirectory }
  })
})
