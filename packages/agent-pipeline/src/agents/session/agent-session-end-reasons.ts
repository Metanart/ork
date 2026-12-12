export const AGENT_SESSION_END_REASONS = [
  'agent-ended',
  'agent-step-limit',
  'repeated-agent-step-limit',
  'duration-limit',
  'token-limit',
  'tool-call-limit',
  'token-allowance',
  'deadline'
] as const
