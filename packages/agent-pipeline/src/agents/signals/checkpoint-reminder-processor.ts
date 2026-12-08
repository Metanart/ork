import type { InputProcessor } from '@mastra/core/processors'

import { readFinishedDocumentPaths } from '@/workspaces'

import { formatDocumentPath } from '../documents/format-document-path.js'
import type { TAgentSessionOngoingRule } from '../runtime/resolve-agent-runtime.types.js'
import { isStopWarningSent } from '../session/session-stop-warning.js'

const CHECKPOINT_REMINDER =
  'Update your handover at /session/handover.md now: what is done, what is in progress, the next steps and the open questions. Do not finish it with finish-document: a finished document can no longer be changed, and the session goes on.'

const HANDOVER_PATH = formatDocumentPath('handover')

export function createCheckpointReminderProcessor({
  stepInterval
}: TAgentSessionOngoingRule): InputProcessor {
  return {
    id: 'checkpoint-reminder',
    processInputStep: async ({ stepNumber, requestContext, sendSignal }) => {
      if (stepNumber === 0 || stepNumber % stepInterval !== 0 || requestContext === undefined) {
        return
      }
      if (
        isStopWarningSent(requestContext) ||
        readFinishedDocumentPaths(requestContext).includes(HANDOVER_PATH)
      ) {
        return
      }
      await sendSignal?.({
        type: 'reactive',
        contents: CHECKPOINT_REMINDER,
        attributes: { reason: 'checkpoint-reminder' }
      })
    }
  }
}
