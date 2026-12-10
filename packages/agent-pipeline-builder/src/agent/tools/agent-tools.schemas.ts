import { z } from 'zod'

export const agentToolSchema = z.enum(['finish-document', 'submit-verdict'])

export const agentToolJsonSchemaPropertySchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('string'),
    enum: z.array(z.string()),
    description: z.string()
  }),
  z.strictObject({ type: z.literal('boolean'), description: z.string() }),
  z.strictObject({
    type: z.literal('array'),
    items: z.strictObject({ type: z.literal('string') }),
    description: z.string()
  })
])

export const agentToolJsonSchemaSchema = z.strictObject({
  type: z.literal('object'),
  properties: z.record(z.string(), agentToolJsonSchemaPropertySchema),
  required: z.array(z.string()),
  additionalProperties: z.literal(false)
})

export const agentToolPresetSchema = z.strictObject({
  name: agentToolSchema,
  description: z.string(),
  inputSchema: agentToolJsonSchemaSchema,
  outputSchema: agentToolJsonSchemaSchema
})
