import type { TReviewerSessionTaskOptions } from './round.types.js'

export function formatDeveloperSessionTask(taskFileName: string): string {
  return 'Your task is in the given document "' + taskFileName + '". Read it and do the task.'
}

export function formatReviewerSessionTask({
  taskFileName,
  reportFileName
}: TReviewerSessionTaskOptions): string {
  return [
    'A developer did the task of the given document "' +
      taskFileName +
      '" and wrote the given document "' +
      reportFileName +
      '" about the work.',
    'Review the work against the task, write your findings and submit your verdict.'
  ].join(' ')
}
