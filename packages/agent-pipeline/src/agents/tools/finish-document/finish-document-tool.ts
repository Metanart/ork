import { posix } from 'node:path'
import type { RequestContext } from '@mastra/core/request-context'
import { createTool, type Tool } from '@mastra/core/tools'
import type { WorkspaceFilesystem } from '@mastra/core/workspace'

import { checkContractFile, type TContractForm } from '@/contracts'
import {
  finishSessionDocument,
  readFinishedDocumentPaths,
  removeUnfinishedDocumentMark
} from '@/workspaces'

import { formatDocumentPath } from '../../documents/format-document-path.js'
import { readDocumentText } from '../../documents/read-document-text.js'
import { AGENT_DOCUMENT_KINDS } from '../../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'
import type {
  TAgentDocumentKind,
  TAgentDocumentKindDetails
} from '../../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.types.js'

import {
  finishDocumentInputSchema,
  finishDocumentResultSchema
} from './finish-document-tool.schemas.js'
import type {
  TFinishDocumentInput,
  TFinishDocumentProblem,
  TFinishDocumentResult
} from './finish-document-tool.types.js'

const FINISH_DOCUMENT_DESCRIPTION = `Finishes a document you wrote in this session, such as /session/report.md, after checking it. The file must exist and have text. When its kind has a form, it must have every section of the form, each filled with more than its guidance, and stay within the size limit. It must have no section headed "Not covered": a document with that section is not finished.

When a check fails, the document stays unfinished and the result names every problem by its code. Fix them and call the tool again.

A finished document can no longer be changed: every write to it fails with DOCUMENT_FINISHED. Finish a document as your last action on it.`

const NOT_COVERED_HEADING_PATTERN = /^## Not covered\s*$/im

type TDocumentCheck = {
  readonly documentPath: string
  readonly requestContext: RequestContext
  readonly filesystem: WorkspaceFilesystem
}

function normalizeDocumentPath(path: string): string {
  return posix.normalize(`/${path}`)
}

function listFormProblems(form: TContractForm, text: string): readonly TFinishDocumentProblem[] {
  const { missingSections, emptySections, characterCount, maxCharacterCount } = checkContractFile(
    form,
    text
  )
  return [
    ...missingSections.map((heading) => ({ code: 'SECTION_MISSING' as const, heading })),
    ...emptySections.map((heading) => ({ code: 'SECTION_EMPTY' as const, heading })),
    ...(characterCount > maxCharacterCount
      ? [{ code: 'DOCUMENT_TOO_LONG' as const, characterCount, maxCharacterCount }]
      : [])
  ]
}

async function findFileProblem({
  documentPath,
  requestContext,
  filesystem
}: TDocumentCheck): Promise<TFinishDocumentProblem | undefined> {
  if (readFinishedDocumentPaths(requestContext).includes(documentPath)) {
    return { code: 'DOCUMENT_ALREADY_FINISHED' }
  }
  if (!(await filesystem.exists(documentPath))) {
    return { code: 'DOCUMENT_MISSING' }
  }
  return undefined
}

function findTextProblems(
  kind: TAgentDocumentKind,
  text: string
): readonly TFinishDocumentProblem[] {
  if (text.trim() === '') {
    return [{ code: 'DOCUMENT_EMPTY' }]
  }
  const { form }: TAgentDocumentKindDetails = AGENT_DOCUMENT_KINDS[kind]
  const formProblems = form === undefined ? [] : listFormProblems(form, text)
  if (formProblems.length > 0) {
    return formProblems
  }
  if (NOT_COVERED_HEADING_PATTERN.test(text)) {
    return [{ code: 'NOT_COVERED_SECTION_PRESENT' }]
  }
  return []
}

async function tryFinishDocument(
  kind: TAgentDocumentKind,
  check: TDocumentCheck
): Promise<readonly TFinishDocumentProblem[]> {
  const fileProblem = await findFileProblem(check)
  if (fileProblem !== undefined) {
    return [fileProblem]
  }
  const { documentPath, requestContext, filesystem } = check
  const text = await readDocumentText(filesystem, documentPath)
  const unmarkedText = removeUnfinishedDocumentMark(text)
  const textProblems = findTextProblems(kind, unmarkedText)
  if (textProblems.length > 0) {
    return textProblems
  }
  if (unmarkedText !== text) {
    await filesystem.writeFile(documentPath, unmarkedText)
  }
  finishSessionDocument(requestContext, documentPath)
  return []
}

export function createFinishDocumentTool(
  writtenDocumentKinds: readonly TAgentDocumentKind[]
): Tool<TFinishDocumentInput, TFinishDocumentResult> {
  const documentKindsByPath = new Map(
    writtenDocumentKinds.map((kind) => [formatDocumentPath(kind), kind] as const)
  )
  return createTool({
    id: 'finish-document',
    description: FINISH_DOCUMENT_DESCRIPTION,
    inputSchema: finishDocumentInputSchema,
    outputSchema: finishDocumentResultSchema,
    execute: async ({ path }, { requestContext, workspace }): Promise<TFinishDocumentResult> => {
      const filesystem = workspace?.filesystem
      if (requestContext === undefined || filesystem === undefined) {
        throw new Error('finish-document runs only in a session with a workspace')
      }
      const documentPath = normalizeDocumentPath(path)
      const kind = documentKindsByPath.get(documentPath)
      const problems =
        kind === undefined
          ? [{ code: 'UNKNOWN_DOCUMENT' as const, documentPaths: [...documentKindsByPath.keys()] }]
          : await tryFinishDocument(kind, { documentPath, requestContext, filesystem })
      if (problems.length > 0) {
        return { status: 'not-finished', path: documentPath, problems: [...problems] }
      }
      return { status: 'finished', path: documentPath }
    }
  })
}
