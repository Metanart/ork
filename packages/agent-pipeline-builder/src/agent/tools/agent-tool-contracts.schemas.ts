import { z } from 'zod'

import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import { WRITTEN_DOCUMENT_KINDS } from '../../document/kinds/written-document-kinds.js'
import { AGENT_VERDICTS } from '../verdicts/agent-verdicts.js'

import {
  FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS,
  SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS
} from './agent-tool-field-descriptions.js'

export function buildFinishDocumentToolInputSchema(
  documentKinds: readonly TWrittenDocumentKind[]
): z.ZodObject<{ documentKind: z.ZodEnum<Record<TWrittenDocumentKind, TWrittenDocumentKind>> }> {
  return z.strictObject({
    documentKind: z
      .enum(documentKinds)
      .describe(FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.documentKind)
  })
}

export const finishDocumentToolInputSchema =
  buildFinishDocumentToolInputSchema(WRITTEN_DOCUMENT_KINDS)

export const finishDocumentToolOutputSchema = z.strictObject({
  isFinished: z.boolean().describe(FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.isFinished),
  problems: z.array(z.string()).describe(FINISH_DOCUMENT_TOOL_FIELD_DESCRIPTIONS.problems)
})

export const submitVerdictToolInputSchema = z.strictObject({
  verdict: z.enum(AGENT_VERDICTS).describe(SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.verdict)
})

export const submitVerdictToolOutputSchema = z.strictObject({
  isSubmitted: z.boolean().describe(SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.isSubmitted),
  problems: z.array(z.string()).describe(SUBMIT_VERDICT_TOOL_FIELD_DESCRIPTIONS.problems)
})
