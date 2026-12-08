import type { TAgentRole } from '../../agent-role/types/agent-role.types.js'

import type { AGENT_SPECIALIZATIONS_BY_ROLE } from './agent-specialization-by-role.js'

export type TAgentSpecializationByRole = {
  readonly [GRole in TAgentRole]: (typeof AGENT_SPECIALIZATIONS_BY_ROLE)[GRole][number]
}
