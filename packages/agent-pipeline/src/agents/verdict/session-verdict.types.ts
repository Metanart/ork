import type { TAgentVerdict } from '@metanart/agent-pipeline-builder'

export type TSubmitSessionVerdictOptions = {
  readonly sessionDirectory: string
  readonly verdict: TAgentVerdict
}
