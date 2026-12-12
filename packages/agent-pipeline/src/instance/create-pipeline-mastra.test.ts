import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { buildPipelinePreset } from '@metanart/agent-pipeline-builder'

import {
  createScriptedPipelineAgents,
  DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  useTemporaryDirectories
} from '@/test-fixtures'
import { createPipelineWorkflows } from '@/workflows'

import { createPipelineMastra } from './create-pipeline-mastra.js'

const PIPELINE_PRESET_NAME = 'develop-and-review'
const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'

const createTemporaryDirectory = useTemporaryDirectories()

type TScriptedPipelineMastraOptions = {
  readonly dataDirectory: string
  readonly tasksDirectory: string
}

function createScriptedPipelineMastra({
  dataDirectory,
  tasksDirectory
}: TScriptedPipelineMastraOptions): ReturnType<typeof createPipelineMastra> {
  const { agentByName, agentPresetByName } = createScriptedPipelineAgents({
    developer: DEVELOPER_ANSWERS_WITH_REPORT,
    reviewer: REVIEWER_ANSWERS_WITH_APPROVAL
  })
  return createPipelineMastra({
    agentByName,
    workflowByName: createPipelineWorkflows({
      pipelinePresetByName: {
        [PIPELINE_PRESET_NAME]: buildPipelinePreset(
          DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
          agentPresetByName
        )
      },
      agentByName,
      agentPresetByName,
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      tasksDirectory
    }),
    dataDirectory
  })
}

describe('createPipelineMastra', () => {
  it('keeps a finished pipeline run in the data directory for the next instance', async () => {
    const temporaryDirectory = await createTemporaryDirectory()
    const directories = {
      dataDirectory: join(temporaryDirectory, 'data'),
      tasksDirectory: join(temporaryDirectory, 'tasks')
    }
    const firstMastra = createScriptedPipelineMastra(directories)
    const run = await firstMastra.getWorkflow(PIPELINE_PRESET_NAME).createRun()
    await run.start({ inputData: { taskId: TASK_ID, task: TASK_TEXT } })
    await firstMastra.shutdown()

    const nextMastra = createScriptedPipelineMastra(directories)
    const keptRun = await nextMastra.getWorkflow(PIPELINE_PRESET_NAME).getWorkflowRunById(run.runId)
    await nextMastra.shutdown()

    expect(keptRun).toMatchObject({ runId: run.runId, status: 'success' })
  })
})
