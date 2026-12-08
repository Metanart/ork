import type { TAgentProfileTexts } from '../types/agent-profile-text.types.js'

export const AGENT_PROFILE_TEXTS = {
  role: ({ role, description }) => `Role: ${role}. ${description}`,
  specialization: ({ specialization, description }) =>
    `Specialization: ${specialization}. ${description}`
} as const satisfies TAgentProfileTexts
