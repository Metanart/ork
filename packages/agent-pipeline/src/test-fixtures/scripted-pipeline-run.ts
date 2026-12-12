import {
  buildPipelinePreset,
  type TPipelineCyclePreset,
  type TPipelinePreset,
  type TPipelinePresetDefinition
} from '@metanart/agent-pipeline-builder'

import type { TPipelineRun, TPipelineSettings, TWorkflowRunIds } from '@/pipelines'
import { openTaskFolder, type TTaskFolder } from '@/tasks'

import {
  createScriptedPipelineAgents,
  type TScriptedAnswersByAgentPresetName,
  type TScriptedPipelineAgents
} from './scripted-pipeline-agents.js'
import { DOCUMENT_KIND_PRESET_BY_KIND } from './scripted-round-agent.js'

export const SCRIPTED_PIPELINE_TASK_ID = 'parse-duration'

export const SCRIPTED_PIPELINE_TASK_TEXT = 'Add the function parseDuration to the work folder.'

export const SCRIPTED_PIPELINE_RUN_STARTED_AT = '2026-12-12T09:00:00.000Z'

export const DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION = {
  cycles: [
    {
      name: 'design',
      round: {
        steps: {
          work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
          review: { agentPresetName: 'reviewer' }
        }
      }
    },
    {
      name: 'develop',
      givenDocuments: [{ cycleName: 'design', stepKind: 'work' }],
      round: {
        steps: {
          work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
          review: { agentPresetName: 'reviewer' }
        }
      }
    }
  ]
} as const satisfies TPipelinePresetDefinition

export const DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION = {
  cycles: [
    {
      name: 'develop',
      round: {
        steps: {
          work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
          review: { agentPresetName: 'reviewer' }
        }
      }
    }
  ]
} as const satisfies TPipelinePresetDefinition

export type TOpenScriptedPipelineRunOptions = {
  readonly tasksDirectory: string
  readonly answersByAgentPresetName?: TScriptedAnswersByAgentPresetName
}

export type TScriptedPipelineRun = {
  readonly taskFolder: TTaskFolder
  /** A run of the pipeline "design", then "develop" that has started its first cycle. */
  readonly pipelineRun: TPipelineRun
  readonly designCyclePreset: TPipelineCyclePreset
  readonly developCyclePreset: TPipelineCyclePreset
  readonly scriptedAgents: TScriptedPipelineAgents
  readonly stepOptions: TWorkflowRunIds &
    TPipelineSettings & { readonly pipelineLimits: TPipelinePreset['limits'] }
}

function findCyclePreset(pipelinePreset: TPipelinePreset, cycleName: string): TPipelineCyclePreset {
  const cyclePreset = pipelinePreset.cycles.find(
    (pipelineCyclePreset) => pipelineCyclePreset.name === cycleName
  )
  if (cyclePreset === undefined) {
    throw new Error(`The pipeline preset of the test has no cycle "${cycleName}"`)
  }
  return cyclePreset
}

export async function openScriptedPipelineRun({
  tasksDirectory,
  answersByAgentPresetName = {}
}: TOpenScriptedPipelineRunOptions): Promise<TScriptedPipelineRun> {
  const taskFolder = await openTaskFolder({
    tasksDirectory,
    taskId: SCRIPTED_PIPELINE_TASK_ID,
    task: SCRIPTED_PIPELINE_TASK_TEXT
  })
  const scriptedAgents = createScriptedPipelineAgents(answersByAgentPresetName)
  const { agentByName, agentPresetByName } = scriptedAgents
  const pipelinePreset = buildPipelinePreset(
    DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
    agentPresetByName
  )
  return {
    taskFolder,
    pipelineRun: {
      taskId: SCRIPTED_PIPELINE_TASK_ID,
      task: SCRIPTED_PIPELINE_TASK_TEXT,
      workDirectory: taskFolder.workDirectory,
      taskDirectory: taskFolder.taskDirectory,
      startedAt: SCRIPTED_PIPELINE_RUN_STARTED_AT,
      cycles: [{ name: 'design', rounds: [] }]
    },
    designCyclePreset: findCyclePreset(pipelinePreset, 'design'),
    developCyclePreset: findCyclePreset(pipelinePreset, 'develop'),
    scriptedAgents,
    stepOptions: {
      runId: 'run-of-the-test',
      workflowId: 'workflow-of-the-test',
      tasksDirectory,
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      agentByName,
      agentPresetByName,
      pipelineLimits: pipelinePreset.limits
    }
  }
}

function isSystemMessage(message: unknown): message is { role: 'system'; content: unknown } {
  return (
    typeof message === 'object' &&
    message !== null &&
    'role' in message &&
    message.role === 'system' &&
    'content' in message
  )
}

export function readSystemMessageContents(prompt: readonly unknown[] = []): unknown[] {
  return prompt.filter(isSystemMessage).map((message) => message.content)
}
