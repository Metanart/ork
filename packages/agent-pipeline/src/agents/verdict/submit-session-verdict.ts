import { writeFile } from 'node:fs/promises'

import type { TSubmitVerdictToolOutput } from '@metanart/agent-pipeline-builder'

import { isFileSystemError } from '../documents/is-file-system-error.js'
import { isSessionDocumentFinished } from '../documents/is-session-document-finished.js'
import { FINISH_DOCUMENT_TOOL_NAME } from '../tools/agent-tool-names.js'

import { readSessionVerdict } from './read-session-verdict.js'
import type { TSubmitSessionVerdictOptions } from './session-verdict.types.js'
import { resolveSessionVerdictPath } from './session-verdict-path.js'

const VERDICT_DOCUMENT_KIND = 'findings'
const SUBMITTED: TSubmitVerdictToolOutput = { isSubmitted: true, problems: [] }

export async function submitSessionVerdict({
  sessionDirectory,
  verdict
}: TSubmitSessionVerdictOptions): Promise<TSubmitVerdictToolOutput> {
  if (!(await isSessionDocumentFinished(sessionDirectory, VERDICT_DOCUMENT_KIND))) {
    return {
      isSubmitted: false,
      problems: [
        'The document "' +
          VERDICT_DOCUMENT_KIND +
          '" is not finished. Finish it with the tool "' +
          FINISH_DOCUMENT_TOOL_NAME +
          '", and then submit the verdict.'
      ]
    }
  }
  try {
    await writeFile(resolveSessionVerdictPath(sessionDirectory), verdict, { flag: 'wx' })
    return SUBMITTED
  } catch (error) {
    if (!isFileSystemError(error, 'EEXIST')) {
      throw error
    }
  }
  const submittedVerdict = await readSessionVerdict(sessionDirectory)
  if (submittedVerdict === verdict) {
    return SUBMITTED
  }
  return {
    isSubmitted: false,
    problems: [
      'The verdict "' +
        String(submittedVerdict) +
        '" is already submitted and can no longer be changed.'
    ]
  }
}
