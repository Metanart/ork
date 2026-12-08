import type { TAgentStopWarningTexts } from '../types/agent-stop-warning-text.types.js'

export const AGENT_STOP_WARNING_TEXTS = {
  usedShare: ({ usedPercent, limitNoun }) =>
    `and it has used ${String(usedPercent)}% of its ${limitNoun}.`,
  closeToLimit: ({ scopeName, usedShare }) =>
    `You are close to the limit of ${scopeName}, ${usedShare}`,
  stepsLeft: ({ stepsLeft, scopeName, usedShare }) => {
    const stepsLeftPhrase = stepsLeft === 1 ? '1 step is' : `${String(stepsLeft)} steps are`
    return `About ${stepsLeftPhrase} left in ${scopeName}, ${usedShare}`
  },
  atLimit: ({ scopeName, modeWarning }) => `At the limit, ${scopeName} ${modeWarning}`,
  completeDocument: ({ documentKind, documentPath }) =>
    `Complete the ${documentKind} at ${documentPath} and finish it with finish-document.`,
  lastStep: 'This is your last step. Finish and close your documents now.'
} as const satisfies TAgentStopWarningTexts
