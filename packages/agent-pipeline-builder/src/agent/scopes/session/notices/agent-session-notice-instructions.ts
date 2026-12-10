import type { TAgentSessionNoticeInstructions } from './agent-session-notices.types.js'

export const DEFAULT_AGENT_SESSION_NOTICE_INSTRUCTIONS = {
  'update-checkpoint':
    'Update your handover now, so that the work can go on from it if your session is stopped.',
  'write-handover':
    'Your session is stopped. Write your report and your handover now and do no other work: only a few steps are left for this.'
} as const satisfies TAgentSessionNoticeInstructions
