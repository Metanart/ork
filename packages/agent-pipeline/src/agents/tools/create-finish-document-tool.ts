import { z } from 'zod'
import { createTool, type Tool } from '@mastra/core/tools'

import type {
  TFinishDocumentToolOutput,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

import { finishSessionDocument } from '../documents/finish-session-document.js'
import { findSessionDirectory } from '../session/session-request-context.js'

import type { TCreateFinishDocumentToolOptions } from './agent-tools.types.js'

const NO_SESSION_PROBLEM =
  'There is no session, so there is no document to finish. Documents exist only in a session that the pipeline opens.'

function findDocumentKind(
  toolInput: unknown,
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
): TWrittenDocumentKind | undefined {
  if (typeof toolInput !== 'object' || toolInput === null || !('documentKind' in toolInput)) {
    return undefined
  }
  return writtenDocumentKinds.find((documentKind) => documentKind === toolInput.documentKind)
}

function formatUnknownDocumentKindProblem(
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
): string {
  return (
    'This is not a document of yours. Your documents: ' +
    writtenDocumentKinds.map((documentKind) => '"' + documentKind + '"').join(', ') +
    '.'
  )
}

export function createFinishDocumentTool({
  toolPreset,
  writtenDocumentKinds,
  documentKindPresetByKind
}: TCreateFinishDocumentToolOptions): Tool {
  return createTool({
    id: toolPreset.name,
    description: toolPreset.description,
    inputSchema: z.fromJSONSchema(toolPreset.inputSchema),
    outputSchema: z.fromJSONSchema(toolPreset.outputSchema),
    execute: async (toolInput, { requestContext }): Promise<TFinishDocumentToolOutput> => {
      const sessionDirectory = findSessionDirectory(requestContext)
      if (sessionDirectory === undefined) {
        return { isFinished: false, problems: [NO_SESSION_PROBLEM] }
      }
      const documentKind = findDocumentKind(toolInput, writtenDocumentKinds)
      if (documentKind === undefined) {
        return {
          isFinished: false,
          problems: [formatUnknownDocumentKindProblem(writtenDocumentKinds)]
        }
      }
      return finishSessionDocument({
        sessionDirectory,
        documentKindPreset: documentKindPresetByKind[documentKind]
      })
    }
  })
}
