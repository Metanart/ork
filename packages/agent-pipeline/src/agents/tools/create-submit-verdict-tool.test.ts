import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RequestContext } from '@mastra/core/request-context'

import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TAgentToolPreset
} from '@metanart/agent-pipeline-builder'

import { finishSessionDocument } from '../documents/finish-session-document.js'
import { openSessionDocuments } from '../documents/open-session-documents.js'
import { resolveDocumentFilePath } from '../documents/session-document-paths.js'
import { createSessionRequestContext } from '../session/session-request-context.js'
import { writeFilledDocumentText } from '../test-fixtures/document-texts.js'
import { useTemporaryDirectories } from '../test-fixtures/temporary-directory.js'
import { readSessionVerdict } from '../verdict/read-session-verdict.js'

import { createSubmitVerdictTool } from './create-submit-verdict-tool.js'

const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()
const REVIEWER_PRESET = buildAgentPreset({ role: 'reviewer' })

const createTemporaryDirectory = useTemporaryDirectories()

function findSubmitVerdictToolPreset(): TAgentToolPreset {
  const toolPreset = REVIEWER_PRESET.tools.find((tool) => tool.name === 'submit-verdict')
  if (toolPreset === undefined) {
    throw new Error('The reviewer preset has no submit-verdict tool')
  }
  return toolPreset
}

async function openSession(hasFinishedFindings: boolean): Promise<string> {
  const sessionDirectory = join(await createTemporaryDirectory(), 'session')
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: REVIEWER_PRESET.writtenDocumentKinds,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  if (hasFinishedFindings) {
    await writeFile(
      resolveDocumentFilePath(sessionDirectory, 'findings'),
      writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.findings)
    )
    await finishSessionDocument({
      sessionDirectory,
      documentKindPreset: DOCUMENT_KIND_PRESET_BY_KIND.findings
    })
  }
  return sessionDirectory
}

function submitVerdict(verdict: string, requestContext: RequestContext): Promise<unknown> {
  const tool = createSubmitVerdictTool({ toolPreset: findSubmitVerdictToolPreset() })
  return Promise.resolve(tool.execute?.({ verdict }, { requestContext }))
}

describe('createSubmitVerdictTool', () => {
  it('takes its name and its description from the tool preset', () => {
    const toolPreset = findSubmitVerdictToolPreset()

    const tool = createSubmitVerdictTool({ toolPreset })

    expect({ id: tool.id, description: tool.description }).toEqual({
      id: 'submit-verdict',
      description: toolPreset.description
    })
  })

  it('submits the verdict of a session with finished findings', async () => {
    const sessionDirectory = await openSession(true)

    const toolOutput = await submitVerdict(
      'changes-required',
      createSessionRequestContext({ sessionDirectory })
    )

    expect(toolOutput).toEqual({ isSubmitted: true, problems: [] })
    expect(await readSessionVerdict(sessionDirectory)).toBe('changes-required')
  })

  it('names what stops the verdict when the findings are not finished', async () => {
    const sessionDirectory = await openSession(false)

    const toolOutput = await submitVerdict(
      'approved',
      createSessionRequestContext({ sessionDirectory })
    )

    expect(toolOutput).toEqual({
      isSubmitted: false,
      problems: [expect.stringContaining('"findings"')]
    })
  })

  it('does not submit what is not a verdict', async () => {
    const sessionDirectory = await openSession(true)

    const toolOutput = await submitVerdict(
      'maybe',
      createSessionRequestContext({ sessionDirectory })
    )

    expect(toolOutput).not.toMatchObject({ isSubmitted: true })
    expect(await readSessionVerdict(sessionDirectory)).toBeNull()
  })

  it('says that there is no session when the request names none', async () => {
    const toolOutput = await submitVerdict('approved', new RequestContext())

    expect(toolOutput).toEqual({
      isSubmitted: false,
      problems: [expect.stringContaining('session')]
    })
  })
})
