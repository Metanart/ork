export function formatTaskSentence(taskFileName: string): string {
  return 'Your task is in the given document "' + taskFileName + '".'
}

export function formatPreviousFindingsSentence(findingsFileName: string): string {
  return (
    'The given document "' +
    findingsFileName +
    '" has the findings of the previous review: check that each is resolved.'
  )
}
