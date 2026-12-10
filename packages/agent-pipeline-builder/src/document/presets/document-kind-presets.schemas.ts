import { z } from 'zod'

import { writtenDocumentKindSchema } from '../kinds/document-kinds.schemas.js'

const DOCUMENT_SECTION_HEADING_PATTERN = /^\S(?:.*\S)?$/

export const documentSectionHeadingSchema = z
  .string()
  .regex(
    DOCUMENT_SECTION_HEADING_PATTERN,
    'The heading of a section is one line with text and without spaces at its edges.'
  )

export const documentSectionSchema = z.strictObject({
  heading: documentSectionHeadingSchema,
  isRequired: z.boolean(),
  instructions: z.string()
})

export const documentSectionsSchema = z
  .array(documentSectionSchema)
  .readonly()
  .check((context) => {
    const seenSectionHeadings = new Set<string>()

    for (const [sectionIndex, section] of context.value.entries()) {
      if (seenSectionHeadings.has(section.heading)) {
        context.issues.push({
          code: 'custom',
          message: 'A document kind has the heading of a section only once.',
          path: [sectionIndex, 'heading'],
          input: section.heading
        })
      }

      seenSectionHeadings.add(section.heading)
    }
  })

export const documentKindFormDefinitionSchema = z.strictObject({
  purpose: z.string().exactOptional(),
  sections: documentSectionsSchema.exactOptional()
})

export const documentKindFormDefinitionByKindSchema = z.partialRecord(
  writtenDocumentKindSchema,
  documentKindFormDefinitionSchema
)

export const documentKindPresetSchema = z.strictObject({
  kind: writtenDocumentKindSchema,
  format: z.literal('markdown'),
  purpose: z.string(),
  sections: documentSectionsSchema,
  template: z.string()
})
