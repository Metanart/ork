import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { buildDocumentKindPresets } from '@metanart/agent-pipeline-builder'

import { writeFilledDocumentText } from '../test-fixtures/document-texts.js'
import { useTemporaryDirectories } from '../test-fixtures/temporary-directory.js'

import { finishSessionDocument } from './finish-session-document.js'
import { openSessionDocuments } from './open-session-documents.js'
import { readFinishedDocumentKinds } from './read-finished-document-kinds.js'
import { resolveDocumentFilePath } from './session-document-paths.js'

const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()
const REPORT_PRESET = DOCUMENT_KIND_PRESET_BY_KIND.report
const HANDOVER_PRESET = DOCUMENT_KIND_PRESET_BY_KIND.handover
const WRITTEN_DOCUMENT_KINDS = ['report', 'handover'] as const

const createTemporaryDirectory = useTemporaryDirectories()

async function openDeveloperDocuments(): Promise<string> {
  const sessionDirectory = join(await createTemporaryDirectory(), 'session')
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  return sessionDirectory
}

describe('openSessionDocuments', () => {
  it('creates one document of each written kind and no other', async () => {
    const sessionDirectory = await openDeveloperDocuments()

    expect(await readdir(join(sessionDirectory, 'documents'))).toEqual(['handover.md', 'report.md'])
  })

  it('creates each document from the template of its kind', async () => {
    const sessionDirectory = await openDeveloperDocuments()

    expect({
      report: await readFile(resolveDocumentFilePath(sessionDirectory, 'report'), 'utf8'),
      handover: await readFile(resolveDocumentFilePath(sessionDirectory, 'handover'), 'utf8')
    }).toEqual({ report: REPORT_PRESET.template, handover: HANDOVER_PRESET.template })
  })

  it('keeps the text of a document that is already there', async () => {
    const sessionDirectory = await openDeveloperDocuments()
    await writeFile(resolveDocumentFilePath(sessionDirectory, 'report'), 'Written before.')

    await openSessionDocuments({
      sessionDirectory,
      writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS,
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
    })

    expect(await readFile(resolveDocumentFilePath(sessionDirectory, 'report'), 'utf8')).toBe(
      'Written before.'
    )
  })
})

describe('finishSessionDocument', () => {
  it('finishes a document that has every required section', async () => {
    const sessionDirectory = await openDeveloperDocuments()
    await writeFile(
      resolveDocumentFilePath(sessionDirectory, 'report'),
      writeFilledDocumentText(REPORT_PRESET)
    )

    const finishResult = await finishSessionDocument({
      sessionDirectory,
      documentKindPreset: REPORT_PRESET
    })

    expect(finishResult).toEqual({ isFinished: true, problems: [] })
  })

  it('names what a document lacks and leaves it open', async () => {
    const sessionDirectory = await openDeveloperDocuments()

    const finishResult = await finishSessionDocument({
      sessionDirectory,
      documentKindPreset: REPORT_PRESET
    })

    expect(finishResult).toEqual({
      isFinished: false,
      problems: [
        expect.stringContaining('What was done'),
        expect.stringContaining('Decisions'),
        expect.stringContaining('What was checked')
      ]
    })
    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
      })
    ).toEqual([])
  })

  it('names a document that is not there as a problem', async () => {
    const sessionDirectory = await openDeveloperDocuments()
    await rm(resolveDocumentFilePath(sessionDirectory, 'report'))

    const finishResult = await finishSessionDocument({
      sessionDirectory,
      documentKindPreset: REPORT_PRESET
    })

    expect(finishResult).toEqual({
      isFinished: false,
      problems: [expect.stringContaining('/documents/report.md')]
    })
  })

  it('keeps a finished document finished when it is finished again', async () => {
    const sessionDirectory = await openDeveloperDocuments()
    await writeFile(
      resolveDocumentFilePath(sessionDirectory, 'report'),
      writeFilledDocumentText(REPORT_PRESET)
    )
    await finishSessionDocument({ sessionDirectory, documentKindPreset: REPORT_PRESET })

    const finishResult = await finishSessionDocument({
      sessionDirectory,
      documentKindPreset: REPORT_PRESET
    })

    expect(finishResult).toEqual({ isFinished: true, problems: [] })
  })
})

describe('readFinishedDocumentKinds', () => {
  it('names no document before any is finished', async () => {
    const sessionDirectory = await openDeveloperDocuments()

    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
      })
    ).toEqual([])
  })

  it('names the finished documents in the order of the written kinds', async () => {
    const sessionDirectory = await openDeveloperDocuments()
    await writeFile(
      resolveDocumentFilePath(sessionDirectory, 'report'),
      writeFilledDocumentText(REPORT_PRESET)
    )
    await writeFile(
      resolveDocumentFilePath(sessionDirectory, 'handover'),
      writeFilledDocumentText(HANDOVER_PRESET)
    )
    await finishSessionDocument({ sessionDirectory, documentKindPreset: HANDOVER_PRESET })
    await finishSessionDocument({ sessionDirectory, documentKindPreset: REPORT_PRESET })

    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
      })
    ).toEqual(['report', 'handover'])
  })

  it('names only the finished documents', async () => {
    const sessionDirectory = await openDeveloperDocuments()
    await writeFile(
      resolveDocumentFilePath(sessionDirectory, 'handover'),
      writeFilledDocumentText(HANDOVER_PRESET)
    )
    await finishSessionDocument({ sessionDirectory, documentKindPreset: HANDOVER_PRESET })

    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
      })
    ).toEqual(['handover'])
  })

  it('names no document of a session that was never opened', async () => {
    const sessionDirectory = join(await createTemporaryDirectory(), 'missing-session')

    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
      })
    ).toEqual([])
  })
})
