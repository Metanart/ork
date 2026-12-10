import { AgentPipelineBuilderError } from '../errors/agent-pipeline-builder-error.js'

const AGENT_PRESET_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function assertAgentPresetName(agentPresetName: string): void {
  if (AGENT_PRESET_NAME_PATTERN.test(agentPresetName)) {
    return
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-agent-preset-name',
    message:
      'The name of an agent preset is the name of its file: write it in kebab case, with lowercase Latin letters, digits and hyphens.',
    details: { agentPresetName }
  })
}
