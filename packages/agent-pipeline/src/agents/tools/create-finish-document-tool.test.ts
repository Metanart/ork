import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RequestContext } from '@mastra/core/request-context'

import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TAgentToolPreset
} from '@metanart/agent-pipeline-builder'

import { openSessionDocuments } from '../documents/open-session-documents.js'
import { readFinishedDocumentKinds } from '../documents/read-finished-document-kinds.js'
import { resolveDocumentFilePath } from '../documents/session-document-paths.js'
import { createSessionRequestContext } from '../session/session-request-context.js'
import { writeFilledDocumentText } from '../test-fixtures/document-texts.js'
import { useTemporaryDirectories } from '../test-fixtures/temporary-directory.js'

import { createFinishDocumentTool } from './create-finish-document-tool.js'

const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()
const DEVELOPER_PRESET = buildAgentPreset({ role: 'developer' })
const WRITTEN_DOCUMENT_KINDS = DEVELOPER_PRESET.writtenDocumentKinds

const createTemporaryDirectory = useTemporaryDirectories()

function findFinishDocumentToolPreset(): TAgentToolPreset {
  const toolPreset = DEVELOPER_PRESET.tools.find((tool) => tool.name === 'finish-document')
  if (toolPreset === undefined) {
    throw new Error('The developer preset has no finish-document tool')
  }
  return toolPreset
}

function createTool() {
  return createFinishDocumentTool({
    toolPreset: findFinishDocumentToolPreset(),
    writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
}

async function openSession(): Promise<string> {
  const sessionDirectory = join(await createTemporaryDirectory(), 'session')
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  return sessionDirectory
}

function finishDocument(documentKind: string, requestContext: RequestContext): Promise<unknown> {
  return Promise.resolve(createTool().execute?.({ documentKind }, { requestContext }))
}

describe('createFinishDocumentTool', () => {
  it('takes its name and its description from the tool preset', () => {
    const toolPreset = findFinishDocumentToolPreset()

    const tool = createTool()

    expect({ id: tool.id, description: tool.description }).toEqual({
      id: 'finish-document',
      description: toolPreset.description
    })
  })

  it('finishes a document of the session that has every required section', async () => {
    const sessionDirectory = await openSession()
    await writeFile(
      resolveDocumentFilePath(sessionDirectory, 'report'),
      writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.report)
    )

    const toolOutput = await finishDocument(
      'report',
      createSessionRequestContext({ sessionDirectory })
    )

    expect(toolOutput).toEqual({ isFinished: true, problems: [] })
    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
      })
    ).toEqual(['report'])
  })

  it('names what the document lacks and leaves it open', async () => {
    const sessionDirectory = await openSession()

    const toolOutput = await finishDocument(
      'handover',
      createSessionRequestContext({ sessionDirectory })
    )

    expect(toolOutput).toEqual({
      isFinished: false,
      problems: [
        expect.stringContaining('State of the work'),
        expect.stringContaining('Next steps'),
        expect.stringContaining('What to know')
      ]
    })
  })

  it('does not finish a document of a kind that the agent does not write', async () => {
    const sessionDirectory = await openSession()

    const toolOutput = await finishDocument(
      'findings',
      createSessionRequestContext({ sessionDirectory })
    )

    expect(toolOutput).not.toMatchObject({ isFinished: true })
    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: ['findings', ...WRITTEN_DOCUMENT_KINDS]
      })
    ).toEqual([])
  })

  it('says that there is no session when the request names none', async () => {
    const toolOutput = await finishDocument('report', new RequestContext())

    expect(toolOutput).toEqual({
      isFinished: false,
      problems: [expect.stringContaining('session')]
    })
  })
})
