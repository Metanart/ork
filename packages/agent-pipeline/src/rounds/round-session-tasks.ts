import type {
  TDeveloperSessionTaskOptions,
  TRepeatedSessionTaskOptions,
  TReviewerSessionTaskOptions
} from './round.types.js'
import { formatPreviousFindingsSentence, formatTaskSentence } from './round-session-sentences.js'

const REVIEW_SENTENCE =
  'Review the work against the task, write your findings and submit your verdict.'

const DESIGN_REVIEW_SENTENCE =
  'Review the work against the task and the design, write your findings and submit your verdict.'

function formatApprovedDesignSentence(designFileName: string): string {
  return 'The approved design for the task is in the given document "' + designFileName + '".'
}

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

function formatPreviousWorkSentences({
  taskFileName,
  reportFileName,
  findingsFileName
}: TRepeatedSessionTaskOptions): string[] {
  return [
    formatTaskSentence(taskFileName),
    'A developer worked on it before and wrote the given document "' + reportFileName + '".',
    'A reviewer found problems in that work: they are in the given document "' +
      findingsFileName +
      '".'
  ]
}

function formatReviewerTask(
  fileNames: TReviewerSessionTaskOptions,
  previousFindingsSentences: readonly string[]
): string {
  const { designFileName } = fileNames
  if (designFileName === undefined) {
    return [
      formatReviewedWorkSentence(fileNames),
      ...previousFindingsSentences,
      REVIEW_SENTENCE
    ].join(' ')
  }
  return [
    formatReviewedWorkSentence(fileNames),
    formatApprovedDesignSentence(designFileName),
    ...previousFindingsSentences,
    DESIGN_REVIEW_SENTENCE
  ].join(' ')
}

export function formatDeveloperSessionTask({
  taskFileName,
  designFileName
}: TDeveloperSessionTaskOptions): string {
  if (designFileName === undefined) {
    return formatTaskSentence(taskFileName) + ' Read it and do the task.'
  }
  return [
    formatTaskSentence(taskFileName),
    formatApprovedDesignSentence(designFileName),
    'Read them and do the task according to the design.'
  ].join(' ')
}

export function formatRepeatedDeveloperSessionTask(fileNames: TRepeatedSessionTaskOptions): string {
  const { designFileName } = fileNames
  if (designFileName === undefined) {
    return [
      ...formatPreviousWorkSentences(fileNames),
      'Fix the problems and write your report.'
    ].join(' ')
  }
  return [
    ...formatPreviousWorkSentences(fileNames),
    formatApprovedDesignSentence(designFileName),
    'Fix the problems according to the design and write your report.'
  ].join(' ')
}

export function formatReviewerSessionTask(fileNames: TReviewerSessionTaskOptions): string {
  return formatReviewerTask(fileNames, [])
}

export function formatRepeatedReviewerSessionTask({
  findingsFileName,
  ...fileNames
}: TRepeatedSessionTaskOptions): string {
  return formatReviewerTask(fileNames, [formatPreviousFindingsSentence(findingsFileName)])
}
