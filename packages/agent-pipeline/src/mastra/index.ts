import { Mastra } from '@mastra/core'
import { MastraCompositeStore } from '@mastra/core/storage'
import { DuckDBConnection, ObservabilityStorageDuckDB } from '@mastra/duckdb'
import { LibSQLStore } from '@mastra/libsql'
import { MastraStorageExporter, Observability, SensitiveDataFilter } from '@mastra/observability'

import { databaseDeveloperAgent } from './agents/database-developer-agent.js'
import { databaseReviewerAgent } from './agents/database-reviewer-agent.js'
import { logicDeveloperAgent } from './agents/logic-developer-agent.js'
import { logicReviewerAgent } from './agents/logic-reviewer-agent.js'
import { uiDeveloperAgent } from './agents/ui-developer-agent.js'
import { uiReviewerAgent } from './agents/ui-reviewer-agent.js'
import { createDevelopAndReviewWorkflow } from './workflows/develop-and-review-workflow.js'
import { dataDirectory } from './local-directories.js'

const MAX_REVIEW_ROUNDS = 2
const MAX_DEVELOPER_SESSIONS = 3

const developAndReviewWorkflow = createDevelopAndReviewWorkflow({
  developerAgentsBySpecialty: {
    logic: logicDeveloperAgent,
    ui: uiDeveloperAgent,
    database: databaseDeveloperAgent
  },
  reviewerAgentsBySpecialty: {
    logic: logicReviewerAgent,
    ui: uiReviewerAgent,
    database: databaseReviewerAgent
  },
  maxReviewRounds: MAX_REVIEW_ROUNDS,
  maxDeveloperSessions: MAX_DEVELOPER_SESSIONS
})

const observabilityConnection = new DuckDBConnection({
  path: `${dataDirectory}observability.duckdb`
})

export const mastra = new Mastra({
  agents: {
    logicDeveloperAgent,
    logicReviewerAgent,
    uiDeveloperAgent,
    uiReviewerAgent,
    databaseDeveloperAgent,
    databaseReviewerAgent
  },
  workflows: { developAndReviewWorkflow },
  storage: new MastraCompositeStore({
    id: 'agent-pipeline-storage',
    default: new LibSQLStore({
      id: 'agent-pipeline-libsql',
      url: `file:${dataDirectory}mastra.db`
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
