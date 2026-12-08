import type { TAgentDocumentTexts } from '../types/agent-document-text.types.js'

export const AGENT_DOCUMENT_TEXTS = {
  unfinishedMark:
    '> **Unfinished.** Its author was stopped before finishing this document. Its "Not covered" section, if it has one, lists what is missing.',
  unfinishedDocuments: ({ documents }) =>
    [
      'Documents you have not finished:',
      ...documents.map(({ path, guidance }) => `- ${path}: ${guidance}`)
    ].join('\n'),
  formsIntroduction: [
    'Forms of your files:',
    '',
    'Keep every heading of a form as it is and write your text under each heading in place of its guidance. Leave no section empty.'
  ].join('\n'),
  formTitle: ({ title, maxCharacterCount }) =>
    `${title}, at most ${String(maxCharacterCount)} characters:`
} as const satisfies TAgentDocumentTexts
