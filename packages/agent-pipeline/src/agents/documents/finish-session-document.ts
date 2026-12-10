import { readFile, writeFile } from 'node:fs/promises'

import {
  checkDocumentText,
  type TFinishDocumentToolOutput,
  type TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

import { isFileSystemError } from './is-file-system-error.js'
import { isSessionDocumentFinished } from './is-session-document-finished.js'
import {
  formatDocumentMountPath,
  resolveDocumentFilePath,
  resolveFinishedDocumentMarkPath
} from './session-document-paths.js'
import type { TFinishSessionDocumentOptions } from './session-documents.types.js'

async function readDocumentText(
  sessionDirectory: string,
  documentKind: TWrittenDocumentKind
): Promise<string | undefined> {
  try {
    return await readFile(resolveDocumentFilePath(sessionDirectory, documentKind), 'utf8')
  } catch (error) {
    if (isFileSystemError(error, 'ENOENT')) {
      return undefined
    }
    throw error
  }
}

export async function finishSessionDocument({
  sessionDirectory,
  documentKindPreset
}: TFinishSessionDocumentOptions): Promise<TFinishDocumentToolOutput> {
  const documentKind = documentKindPreset.kind
  if (await isSessionDocumentFinished(sessionDirectory, documentKind)) {
    return { isFinished: true, problems: [] }
  }
  const documentText = await readDocumentText(sessionDirectory, documentKind)
  if (documentText === undefined) {
    return {
      isFinished: false,
      problems: [
        'The document "' +
          documentKind +
          '" is not there. Write it at ' +
          formatDocumentMountPath(documentKind) +
          '.'
      ]
    }
  }
  const documentProblems = checkDocumentText(documentKindPreset, documentText)
  if (documentProblems.length > 0) {
    return { isFinished: false, problems: documentProblems.map((problem) => problem.message) }
  }
  await writeFile(resolveFinishedDocumentMarkPath(sessionDirectory, documentKind), '')
  return { isFinished: true, problems: [] }
}
