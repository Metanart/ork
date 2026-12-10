import type { TAgentSessionNoticeTriggerByNotice } from './agent-session-notices.types.js'

export const AGENT_SESSION_NOTICE_TRIGGER_BY_NOTICE = {
  'warn-before-stop': 'threshold',
  'update-checkpoint': 'interval',
  'write-handover': 'stop'
} as const satisfies TAgentSessionNoticeTriggerByNotice
