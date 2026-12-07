import { Mastra } from '@mastra/core'
import { MastraCompositeStore } from '@mastra/core/storage'
import { DuckDBConnection, ObservabilityStorageDuckDB } from '@mastra/duckdb'
import { LibSQLStore } from '@mastra/libsql'
import { MastraStorageExporter, Observability, SensitiveDataFilter } from '@mastra/observability'

import { assistantAgent } from './agents/assistant-agent.js'
import { developerAgent } from './agents/developer-agent.js'
import { reviewerAgent } from './agents/reviewer-agent.js'
import { createDevelopAndReviewWorkflow } from './workflows/develop-and-review-workflow.js'
import { dataDirectory } from './local-directories.js'

const MAX_REVIEW_ROUNDS = 2

const developAndReviewWorkflow = createDevelopAndReviewWorkflow({
  developerAgent,
  reviewerAgent,
  maxReviewRounds: MAX_REVIEW_ROUNDS
})

const observabilityConnection = new DuckDBConnection({
  path: `${dataDirectory}observability.duckdb`
})

export const mastra = new Mastra({
  agents: { assistantAgent, developerAgent, reviewerAgent },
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
