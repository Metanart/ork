import type { TRepeatedSessionTaskOptions, TReviewerSessionTaskOptions } from './round.types.js'
import { formatPreviousFindingsSentence, formatTaskSentence } from './round-session-sentences.js'

const REVIEW_SENTENCE =
  'Review the work against the task, write your findings and submit your verdict.'

function formatReviewedWorkSentence({
  taskFileName,
  reportFileName
}: TReviewerSessionTaskOptions): string {
  return (
    'A developer did the task of the given document "' +
    taskFileName +
    '" and wrote the given document "' +
    reportFileName +
    '" about the work.'
  )
}

export function formatDeveloperSessionTask(taskFileName: string): string {
  return formatTaskSentence(taskFileName) + ' Read it and do the task.'
}

export function formatRepeatedDeveloperSessionTask({
  taskFileName,
  reportFileName,
  findingsFileName
}: TRepeatedSessionTaskOptions): string {
  return [
    formatTaskSentence(taskFileName),
    'A developer worked on it before and wrote the given document "' + reportFileName + '".',
    'A reviewer found problems in that work: they are in the given document "' +
      findingsFileName +
      '".',
    'Fix the problems and write your report.'
  ].join(' ')
}

export function formatReviewerSessionTask(fileNames: TReviewerSessionTaskOptions): string {
  return [formatReviewedWorkSentence(fileNames), REVIEW_SENTENCE].join(' ')
}

export function formatRepeatedReviewerSessionTask({
  findingsFileName,
  ...fileNames
}: TRepeatedSessionTaskOptions): string {
  return [
    formatReviewedWorkSentence(fileNames),
    formatPreviousFindingsSentence(findingsFileName),
    REVIEW_SENTENCE
  ].join(' ')
}
