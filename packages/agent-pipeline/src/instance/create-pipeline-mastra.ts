import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Mastra } from '@mastra/core'
import { LibSQLStore } from '@mastra/libsql'

import type { TCreatePipelineMastraOptions } from './pipeline-mastra.types.js'

const STORAGE_ID = 'agent-pipeline-storage'
const STORAGE_FILE_NAME = 'mastra.db'

export function createPipelineMastra({
  agentByName,
  workflowByName,
  dataDirectory
}: TCreatePipelineMastraOptions): Mastra {
  mkdirSync(dataDirectory, { recursive: true })
  return new Mastra({
    agents: agentByName,
    workflows: workflowByName,
    storage: new LibSQLStore({
      id: STORAGE_ID,
      url: pathToFileURL(join(dataDirectory, STORAGE_FILE_NAME)).href
    })
  })
}
