import type { TWorkAccess } from '@/workspaces'

import type { TAgentScope } from '../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'
import type { TAgentModelPath } from '../../../../agent-pipeline-builder/src/agent/agent-settings.types.js'
import type { TAgentToolName } from '../../../../agent-pipeline-builder/src/agent-tool/agent-tool.types.js'
import type { TAgentProfile } from './parts/agent-profile.types.js'
import type { TAgentScopePreset } from './parts/agent-scope-preset.types.js'

export type TAgentPresetScope = Exclude<TAgentScope, 'task'>

export type TAgentPreset = {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly profile: TAgentProfile
  readonly modelPath: TAgentModelPath
  readonly workAccess: TWorkAccess
  readonly toolNames?: readonly TAgentToolName[]
  readonly instructions?: string
  readonly scopes: {
    readonly [GScope in TAgentPresetScope]?: TAgentScopePreset<GScope>
  }
}
