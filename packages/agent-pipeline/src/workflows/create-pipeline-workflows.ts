import { createPipelineWorkflow } from './create-pipeline-workflow.js'
import type {
  TCreatePipelineWorkflowsOptions,
  TPipelineWorkflowByName
} from './pipeline-workflow.types.js'

export function createPipelineWorkflows({
  pipelinePresetByName,
  ...workflowSettings
}: TCreatePipelineWorkflowsOptions): TPipelineWorkflowByName {
  return Object.fromEntries(
    Object.entries(pipelinePresetByName).map(([pipelinePresetName, pipelinePreset]) => [
      pipelinePresetName,
      createPipelineWorkflow({
        ...workflowSettings,
        workflowId: pipelinePresetName,
        pipelinePreset
      })
    ])
  )
}
