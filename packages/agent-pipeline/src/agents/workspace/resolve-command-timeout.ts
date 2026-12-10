import type { TAgentPreset } from '@metanart/agent-pipeline-builder'

const NO_COMMAND_TIMEOUT = 0

export function resolveCommandTimeout({ toolCall }: TAgentPreset): number {
  return toolCall.limits.duration?.maximum ?? NO_COMMAND_TIMEOUT
}
