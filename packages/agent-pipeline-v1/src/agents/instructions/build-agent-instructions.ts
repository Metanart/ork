import type { TAgentPreset } from '../types/agent-preset.types.js'
import { AGENT_ROLES } from '../types/base/agent-role.js'
import { AGENT_SPECIALIZATIONS } from '../types/base/agent-specialization.js'

function describeProfile({ profile }: TAgentPreset): string {
  const roleLine = `Role: ${profile.role}. ${AGENT_ROLES[profile.role]}`
  if (profile.specialization === undefined) {
    return roleLine
  }
  return `${roleLine}\nSpecialization: ${profile.specialization}. ${AGENT_SPECIALIZATIONS[profile.specialization]}`
}

export function buildAgentInstructions(preset: TAgentPreset): string {
  const profileDescription = describeProfile(preset)
  if (preset.instructions === undefined) {
    return profileDescription
  }
  return `${profileDescription}\n\n${preset.instructions}`
}
