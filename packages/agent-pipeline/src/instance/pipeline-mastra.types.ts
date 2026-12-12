import type { TAgentByName } from '@/agents'
import type { TPipelineWorkflowByName } from '@/workflows'

export type TCreatePipelineMastraOptions = {
  readonly agentByName: TAgentByName
  readonly workflowByName: TPipelineWorkflowByName
  readonly dataDirectory: string
}
