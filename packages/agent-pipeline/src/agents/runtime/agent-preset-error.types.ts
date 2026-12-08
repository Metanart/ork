import type { TAgentPresetScope } from '../types/agent-preset.types.js'
import type { TAgentLimit } from '../../../../agent-pipeline-builder/src/agent-limit/agent-limit.types.js'
import type { TAgentOngoingHandler } from '../../../../agent-pipeline-builder/src/agent/agent-ongoing-handler.types.js'
import type { TAgentSettings } from '../../../../agent-pipeline-builder/src/agent/agent-settings.types.js'
import type { TAgentStopHandler } from '../../../../agent-pipeline-builder/src/agent-stop/agent-stop-handler.types.js'
import type { TAgentToolName } from '../../../../agent-pipeline-builder/src/agent-tool/agent-tool.types.js'

export type TAgentPresetErrorCode =
  | 'UNSUPPORTED_TOOL_NAMES'
  | 'PIPELINE_TOOL_DOCUMENT_NOT_WRITTEN'
  | 'UNSUPPORTED_SETTING'
  | 'UNSUPPORTED_EXTERNAL_STOP_RULE'
  | 'UNSUPPORTED_LIMIT_RULE'
  | 'DUPLICATE_LIMIT_RULE'
  | 'UNSUPPORTED_STOP_HANDLER'
  | 'STOP_HANDLER_DOCUMENT_NOT_WRITTEN'
  | 'WARNING_THRESHOLD_MISSING'
  | 'WARNING_HANDLER_MISSING'
  | 'WARNING_THRESHOLD_NOT_BELOW_MAXIMUM'
  | 'UNSUPPORTED_ONGOING_RULE'
  | 'DUPLICATE_ONGOING_RULE'
  | 'ONGOING_HANDLER_DOCUMENT_NOT_WRITTEN'

export type TAgentPresetErrorDetails = {
  readonly presetId: string
  readonly scope?: TAgentPresetScope
  readonly limit?: TAgentLimit
  readonly settingName?: keyof TAgentSettings
  readonly handler?: TAgentStopHandler | TAgentOngoingHandler
  readonly toolNames?: readonly TAgentToolName[]
}
