import { z } from 'zod'

import { WRITTEN_DOCUMENT_KINDS } from './written-document-kinds.js'

export const writtenDocumentKindSchema = z.enum(WRITTEN_DOCUMENT_KINDS)
