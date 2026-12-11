import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  buildAgentPreset,
  buildDocumentKindPresets,
  type TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

import { finishSessionDocument } from '../documents/finish-session-document.js'
import { openSessionDocuments } from '../documents/open-session-documents.js'
import { resolveDocumentFilePath } from '../documents/session-document-paths.js'
import { writeFilledDocumentText } from '../test-fixtures/document-texts.js'
import { useTemporaryDirectories } from '../test-fixtures/temporary-directory.js'

import { readSessionVerdict } from './read-session-verdict.js'
import { resolveSessionVerdictPath } from './session-verdict-path.js'
import { submitSessionVerdict } from './submit-session-verdict.js'

const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()
const WRITTEN_DOCUMENT_KINDS = buildAgentPreset({ role: 'reviewer' }).writtenDocumentKinds

const createTemporaryDirectory = useTemporaryDirectories()

async function finishDocument(
  sessionDirectory: string,
  documentKind: TWrittenDocumentKind
): Promise<void> {
  const documentKindPreset = DOCUMENT_KIND_PRESET_BY_KIND[documentKind]
  await writeFile(
    resolveDocumentFilePath(sessionDirectory, documentKind),
    writeFilledDocumentText(documentKindPreset)
  )
  await finishSessionDocument({ sessionDirectory, documentKindPreset })
}

async function openSession(
  finishedDocumentKinds: readonly TWrittenDocumentKind[] = ['findings']
): Promise<string> {
  const sessionDirectory = join(await createTemporaryDirectory(), 'session')
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  for (const documentKind of finishedDocumentKinds) {
    await finishDocument(sessionDirectory, documentKind)
  }
  return sessionDirectory
}

describe('submitSessionVerdict', () => {
  it('submits a verdict when the findings are finished', async () => {
    const sessionDirectory = await openSession()

    const toolOutput = await submitSessionVerdict({ sessionDirectory, verdict: 'approved' })

    expect(toolOutput).toEqual({ isSubmitted: true, problems: [] })
  })

  it.each(['approved', 'changes-required'] as const)(
    'keeps the submitted verdict "%s" in the session',
    async (verdict) => {
      const sessionDirectory = await openSession()

      await submitSessionVerdict({ sessionDirectory, verdict })

      expect(await readSessionVerdict(sessionDirectory)).toBe(verdict)
    }
  )

  it('says that the findings are not finished and submits nothing', async () => {
    const sessionDirectory = await openSession([])

    const toolOutput = await submitSessionVerdict({ sessionDirectory, verdict: 'approved' })

    expect(toolOutput).toEqual({
      isSubmitted: false,
      problems: [expect.stringContaining('"findings"')]
    })
    expect(await readSessionVerdict(sessionDirectory)).toBeNull()
  })

  it('does not take another finished document for the findings', async () => {
    const sessionDirectory = await openSession(['handover'])

    const toolOutput = await submitSessionVerdict({ sessionDirectory, verdict: 'approved' })

    expect(toolOutput).toMatchObject({ isSubmitted: false })
  })

  it('accepts the same verdict again', async () => {
    const sessionDirectory = await openSession()
    await submitSessionVerdict({ sessionDirectory, verdict: 'changes-required' })

    const toolOutput = await submitSessionVerdict({ sessionDirectory, verdict: 'changes-required' })

    expect(toolOutput).toEqual({ isSubmitted: true, problems: [] })
  })

  it('refuses another verdict and names the submitted one', async () => {
    const sessionDirectory = await openSession()
    await submitSessionVerdict({ sessionDirectory, verdict: 'changes-required' })

    const toolOutput = await submitSessionVerdict({ sessionDirectory, verdict: 'approved' })

    expect(toolOutput).toEqual({
      isSubmitted: false,
      problems: [expect.stringContaining('"changes-required"')]
    })
  })

  it('keeps the first verdict when another one is refused', async () => {
    const sessionDirectory = await openSession()
    await submitSessionVerdict({ sessionDirectory, verdict: 'changes-required' })

    await submitSessionVerdict({ sessionDirectory, verdict: 'approved' })

    expect(await readSessionVerdict(sessionDirectory)).toBe('changes-required')
  })
})

describe('readSessionVerdict', () => {
  it('reads no verdict from a session without one', async () => {
    const sessionDirectory = await openSession()

    expect(await readSessionVerdict(sessionDirectory)).toBeNull()
  })

  it('refuses a verdict that it does not know', async () => {
    const sessionDirectory = await openSession()
    await writeFile(resolveSessionVerdictPath(sessionDirectory), 'maybe')

    await expect(readSessionVerdict(sessionDirectory)).rejects.toMatchObject({
      code: 'VERDICT_NOT_KNOWN',
      details: { verdictText: 'maybe' }
    })
  })
})
