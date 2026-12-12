import type { TAgentCapabilityInstructions } from './agent-capabilities.types.js'

export const DEFAULT_AGENT_CAPABILITY_INSTRUCTIONS = {
  'read-files': 'You can read the files of the work folder, but you cannot change them.',
  'write-files': 'You can read and change the files of the work folder.',
  'run-commands': 'You can run commands in the work folder.'
} as const satisfies TAgentCapabilityInstructions
