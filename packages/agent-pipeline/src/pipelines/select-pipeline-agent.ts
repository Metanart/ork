import { PipelineError } from './pipeline-error.js'
import type { TPipelineAgent, TSelectPipelineAgentOptions } from './pipeline-run.types.js'

export function selectPipelineAgent({
  agentPresetName,
  agentByName,
  agentPresetByName
}: TSelectPipelineAgentOptions): TPipelineAgent {
  const agent = agentByName[agentPresetName]
  const agentPreset = agentPresetByName[agentPresetName]
  if (agent === undefined || agentPreset === undefined) {
    throw new PipelineError(
      'PIPELINE_AGENT_MISSING',
      `The step needs the agent of the preset "${agentPresetName}", and there is no agent or no agent preset of this name`,
      { agentPresetName }
    )
  }
  return { agent, agentPreset }
}
