import { join } from 'node:path'
import { Mastra } from '@mastra/core'
import { MastraCompositeStore } from '@mastra/core/storage'
import { DuckDBConnection, ObservabilityStorageDuckDB } from '@mastra/duckdb'
import { LibSQLStore } from '@mastra/libsql'
import { MastraStorageExporter, Observability, SensitiveDataFilter } from '@mastra/observability'

import { agents } from '@/agents'
import { dataDirectory, readGithubSettings, rulesDirectory, workspaceDirectory } from '@/config'
import { fetchGithubIssue } from '@/github'
import { createDevelopAndReviewWorkflow, createDevelopIssueWorkflow } from '@/workflows'

const MAX_REVIEW_ROUNDS = 2
const MAX_DEVELOPER_SESSIONS = 3
const MAX_TASK_SESSIONS = 8

const githubSettings = readGithubSettings(process.env)

const developAndReviewOptions = {
  developerAgentsBySpecialty: agents.byRole.developer,
  reviewerAgentsBySpecialty: agents.byRole.reviewer,
  tasksDirectory: workspaceDirectory,
  maxReviewRounds: MAX_REVIEW_ROUNDS,
  maxDeveloperSessions: MAX_DEVELOPER_SESSIONS,
  maxTaskSessions: MAX_TASK_SESSIONS,
  ...(rulesDirectory ? { rulesDirectory } : {})
}

const developAndReviewWorkflow = createDevelopAndReviewWorkflow(developAndReviewOptions)

const developIssueWorkflow = createDevelopIssueWorkflow({
  ...developAndReviewOptions,
  readIssue: (issueNumber) => fetchGithubIssue({ ...githubSettings, issueNumber })
})

const observabilityConnection = new DuckDBConnection({
  path: join(dataDirectory, 'observability.duckdb')
})

export const mastra = new Mastra({
  agents: agents.byId,
  workflows: { developAndReviewWorkflow, developIssueWorkflow },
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
  })
})
