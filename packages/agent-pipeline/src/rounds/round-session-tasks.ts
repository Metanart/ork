import type { TRepeatedSessionTaskOptions, TReviewerSessionTaskOptions } from './round.types.js'

const REVIEW_SENTENCE =
  'Review the work against the task, write your findings and submit your verdict.'

function formatTaskSentence(taskFileName: string): string {
  return 'Your task is in the given document "' + taskFileName + '".'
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
    'The given document "' +
      findingsFileName +
      '" has the findings of the previous review: check that each is resolved.',
    REVIEW_SENTENCE
  ].join(' ')
}
