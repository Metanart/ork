import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Mastra } from '@mastra/core'
import { MastraCompositeStore } from '@mastra/core/storage'
import { DuckDBConnection, ObservabilityStorageDuckDB } from '@mastra/duckdb'
import { LibSQLStore } from '@mastra/libsql'
import { MastraStorageExporter, Observability, SensitiveDataFilter } from '@mastra/observability'

import { assistantAgent } from './agents/assistant-agent.js'

const dataDirectory = fileURLToPath(new URL('../../.data/', import.meta.url))

mkdirSync(dataDirectory, { recursive: true })

const observabilityConnection = new DuckDBConnection({
  path: `${dataDirectory}observability.duckdb`
})

export const mastra = new Mastra({
  agents: { assistantAgent },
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
