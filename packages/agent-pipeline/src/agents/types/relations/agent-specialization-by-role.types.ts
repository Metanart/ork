import type { TAgentRole } from '../../../../../agent-pipeline-builder/src/agent-role/agent-role.types.js'

import type { AGENT_SPECIALIZATIONS_BY_ROLE } from './agent-specialization-by-role.js'

export type TAgentSpecializationByRole = {
  readonly [GRole in TAgentRole]: (typeof AGENT_SPECIALIZATIONS_BY_ROLE)[GRole][number]
}
