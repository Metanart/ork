import type { TDocumentKind } from './document-kind.types.js'

export type TDocumentKindUnfinishedGuidances = Readonly<Record<TDocumentKind, string | undefined>>
