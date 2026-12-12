import { z } from 'zod'

import {
  agentPresetNameSchema,
  pipelinePresetNameSchema
} from '../config/agent-pipeline-builder-config.schemas.js'
import { writtenDocumentKindSchema } from '../document/kinds/document-kinds.schemas.js'
import { WRITTEN_DOCUMENT_KINDS } from '../document/kinds/written-document-kinds.js'

const presetIndexDocumentKindsSchema = z
  .array(writtenDocumentKindSchema)
  .readonly()
  .check((context) => {
    for (const documentKind of WRITTEN_DOCUMENT_KINDS) {
      if (!context.value.includes(documentKind)) {
        context.issues.push({
          code: 'custom',
          message:
            'The preset index names every written document kind, and "' +
            documentKind +
            '" is not named.',
          path: [],
          input: context.value
        })
      }
    }
  })

export const presetIndexSchema = z.strictObject({
  agentPresetNames: z.array(agentPresetNameSchema).readonly(),
  pipelinePresetNames: z.array(pipelinePresetNameSchema).readonly(),
  documentKinds: presetIndexDocumentKindsSchema
})
