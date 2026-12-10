export const FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS = {
  documentKind: 'The kind of the document to finish.',
  isFinished: 'Whether the document is finished. A finished document can no longer be changed.',
  problems:
    'What stops the document from being finished. The list is empty when the document is finished.'
} as const

export const SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS = {
  verdict:
    'Your verdict: "approved" when the work can go on as it is, "changes-required" when it has to be changed first.',
  isSubmitted: 'Whether the verdict is submitted. A submitted verdict can no longer be changed.',
  problems:
    'What stops the verdict from being submitted. The list is empty when the verdict is submitted.'
} as const
