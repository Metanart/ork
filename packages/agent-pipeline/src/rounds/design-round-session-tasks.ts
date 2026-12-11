import type {
  TDesignReviewerSessionTaskOptions,
  TRepeatedDesignSessionTaskOptions
} from './round.types.js'
import { formatPreviousFindingsSentence, formatTaskSentence } from './round-session-sentences.js'

const DESIGN_REVIEW_SENTENCE =
  'Review the design against the task and the code of the work folder, write your findings and submit your verdict.'

function formatReviewedDesignSentence({
  taskFileName,
  designFileName
}: TDesignReviewerSessionTaskOptions): string {
  return (
    'An architect wrote the given document "' +
    designFileName +
    '" for the task of the given document "' +
    taskFileName +
    '".'
  )
}

export function formatArchitectSessionTask(taskFileName: string): string {
  return formatTaskSentence(taskFileName) + ' Read it and write the design for it.'
}

export function formatRepeatedArchitectSessionTask({
  taskFileName,
  designFileName,
  findingsFileName
}: TRepeatedDesignSessionTaskOptions): string {
  return [
    formatTaskSentence(taskFileName),
    'An architect wrote a design for it before: it is in the given document "' +
      designFileName +
      '".',
    'A reviewer found problems in that design: they are in the given document "' +
      findingsFileName +
      '".',
    'Fix the problems and write the design again.'
  ].join(' ')
}

export function formatDesignReviewerSessionTask(
  fileNames: TDesignReviewerSessionTaskOptions
): string {
  return [formatReviewedDesignSentence(fileNames), DESIGN_REVIEW_SENTENCE].join(' ')
}

export function formatRepeatedDesignReviewerSessionTask({
  findingsFileName,
  ...fileNames
}: TRepeatedDesignSessionTaskOptions): string {
  return [
    formatReviewedDesignSentence(fileNames),
    formatPreviousFindingsSentence(findingsFileName),
    DESIGN_REVIEW_SENTENCE
  ].join(' ')
}
