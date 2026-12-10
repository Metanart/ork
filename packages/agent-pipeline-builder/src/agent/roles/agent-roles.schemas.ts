import { z } from 'zod'

import { AGENT_ROLES } from './agent-roles.js'

export const agentRoleSchema = z.enum(AGENT_ROLES)
