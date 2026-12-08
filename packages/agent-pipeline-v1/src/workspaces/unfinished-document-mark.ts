import { readFile, writeFile } from 'node:fs/promises'
import type { RequestContext } from '@mastra/core/request-context'

import { isMissingPathError } from './is-missing-path-error.js'
import { readFinishedDocumentPaths } from './session-documents.js'
import { resolveSessionFilePath } from './session-workspace.js'

const UNFINISHED_DOCUMENT_MARK =
  '> **Unfinished.** Its author was stopped before finishing this document. Its "Not covered" section, if it has one, lists what is missing.'

const UNFINISHED_DOCUMENT_MARK_BLOCK = `${UNFINISHED_DOCUMENT_MARK}\n\n`

export function removeUnfinishedDocumentMark(text: string): string {
  return text.startsWith(UNFINISHED_DOCUMENT_MARK_BLOCK)
    ? text.slice(UNFINISHED_DOCUMENT_MARK_BLOCK.length)
    : text
}

async function readExistingText(filePath: string): Promise<string | undefined> {
  try {
    return await readFile(filePath, 'utf8')
  } catch (error) {
    if (isMissingPathError(error)) {
      return undefined
    }
    throw error
  }
}

export async function markUnfinishedDocument(
  requestContext: RequestContext,
  documentPath: string
): Promise<void> {
  if (readFinishedDocumentPaths(requestContext).includes(documentPath)) {
    return
  }
  const filePath = resolveSessionFilePath(requestContext, documentPath)
  const text = await readExistingText(filePath)
  if (text === undefined || text.startsWith(UNFINISHED_DOCUMENT_MARK)) {
    return
  }
  await writeFile(filePath, `${UNFINISHED_DOCUMENT_MARK_BLOCK}${text}`)
}
