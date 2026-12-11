import type { TAgentVerdict } from '@metanart/agent-pipeline-builder'

export const AGENT_VERDICTS: readonly TAgentVerdict[] = ['approved', 'changes-required']

export function findAgentVerdict(value: unknown): TAgentVerdict | undefined {
  return AGENT_VERDICTS.find((verdict) => verdict === value)
}
