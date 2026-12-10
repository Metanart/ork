import type { TWrittenDocumentKind } from './document-kinds.types.js'

export const WRITTEN_DOCUMENT_KINDS = [
  'task',
  'plan',
  'analysis',
  'design',
  'diagnosis',
  'report',
  'handover',
  'findings'
] as const satisfies readonly TWrittenDocumentKind[]
