import type { InputProcessor } from '@mastra/core/processors'

import { HANDOVER_FILE_NAME } from '../handover-file.js'

interface IHandoverReminderProcessorOptions {
  readonly reminderStepNumber: number
}

const reminder = `You are close to the limit of steps of this session. Finish the action you are in the middle of and start nothing new.

- When the task is done, end with the status "done".
- When the task is not done, write ${HANDOVER_FILE_NAME} in the root of the workspace: what is done, what is in progress, the next steps in order, the open questions. Then end with the status "handover". A new session continues the task from that file.`

export function createHandoverReminderProcessor({
  reminderStepNumber
}: IHandoverReminderProcessorOptions): InputProcessor {
  return {
    id: 'handover-reminder',
    processInputStep: async ({ stepNumber, sendSignal }) => {
      if (stepNumber !== reminderStepNumber) {
        return
      }
      await sendSignal?.({
        type: 'reactive',
        contents: reminder,
        attributes: { reason: 'handover-reminder' }
      })
    }
  }
}
