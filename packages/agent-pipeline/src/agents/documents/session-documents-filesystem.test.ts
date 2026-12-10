import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { buildDocumentKindPresets } from '@metanart/agent-pipeline-builder'

import { writeFilledDocumentText } from '../test-fixtures/document-texts.js'
import { useTemporaryDirectories } from '../test-fixtures/temporary-directory.js'

import { finishSessionDocument } from './finish-session-document.js'
import { openSessionDocuments } from './open-session-documents.js'
import { readFinishedDocumentKinds } from './read-finished-document-kinds.js'
import { resolveDocumentFilePath } from './session-document-paths.js'
import { SessionDocumentsFilesystem } from './session-documents-filesystem.js'

const DOCUMENT_KIND_PRESET_BY_KIND = buildDocumentKindPresets()
const REPORT_PRESET = DOCUMENT_KIND_PRESET_BY_KIND.report
const WRITTEN_DOCUMENT_KINDS = ['report', 'handover'] as const
const FINISHED_REPORT_TEXT = writeFilledDocumentText(REPORT_PRESET)

const createTemporaryDirectory = useTemporaryDirectories()

type TSessionFiles = {
  readonly sessionDirectory: string
  readonly filesystem: SessionDocumentsFilesystem
}

async function openSessionWithFinishedReport(): Promise<TSessionFiles> {
  const sessionDirectory = join(await createTemporaryDirectory(), 'session')
  await openSessionDocuments({
    sessionDirectory,
    writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND
  })
  await writeFile(resolveDocumentFilePath(sessionDirectory, 'report'), FINISHED_REPORT_TEXT)
  await finishSessionDocument({ sessionDirectory, documentKindPreset: REPORT_PRESET })
  return {
    sessionDirectory,
    filesystem: new SessionDocumentsFilesystem({
      sessionDirectory,
      writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
    })
  }
}

function readReport(sessionDirectory: string): Promise<string> {
  return readFile(resolveDocumentFilePath(sessionDirectory, 'report'), 'utf8')
}

const CHANGES_OF_A_FINISHED_DOCUMENT: readonly (readonly [
  string,
  (filesystem: SessionDocumentsFilesystem) => Promise<void>
])[] = [
  ['writing it', (filesystem) => filesystem.writeFile('report.md', 'Changed.')],
  ['writing it by a path with a dot', (filesystem) => filesystem.writeFile('./report.md', 'x')],
  ['appending to it', (filesystem) => filesystem.appendFile('report.md', 'More.')],
  ['deleting it', (filesystem) => filesystem.deleteFile('report.md')],
  ['moving it away', (filesystem) => filesystem.moveFile('report.md', 'old-report.md')],
  [
    'moving another file onto it',
    (filesystem) => filesystem.moveFile('handover.md', 'report.md', { overwrite: true })
  ],
  [
    'copying another file onto it',
    (filesystem) => filesystem.copyFile('handover.md', 'report.md', { overwrite: true })
  ],
  ['removing its directory', (filesystem) => filesystem.rmdir('.', { recursive: true })]
]

describe('SessionDocumentsFilesystem', () => {
  it.each(CHANGES_OF_A_FINISHED_DOCUMENT)(
    'refuses %s when the document is finished',
    async (_changeName, changeDocument) => {
      const { sessionDirectory, filesystem } = await openSessionWithFinishedReport()

      await expect(changeDocument(filesystem)).rejects.toMatchObject({
        code: 'DOCUMENT_FINISHED',
        path: '/documents/report.md'
      })
      expect(await readReport(sessionDirectory)).toBe(FINISHED_REPORT_TEXT)
    }
  )

  it('changes a document that is not finished', async () => {
    const { sessionDirectory, filesystem } = await openSessionWithFinishedReport()

    await filesystem.writeFile('handover.md', 'The state of the work.')

    expect(await readFile(resolveDocumentFilePath(sessionDirectory, 'handover'), 'utf8')).toBe(
      'The state of the work.'
    )
  })

  it('reads a finished document', async () => {
    const { filesystem } = await openSessionWithFinishedReport()

    expect(await filesystem.readFile('report.md', { encoding: 'utf8' })).toBe(FINISHED_REPORT_TEXT)
  })

  it('does not let a document be finished by writing a file', async () => {
    const { sessionDirectory, filesystem } = await openSessionWithFinishedReport()

    await expect(filesystem.writeFile('../finished-documents/handover', '')).rejects.toBeInstanceOf(
      Error
    )
    expect(
      await readFinishedDocumentKinds({
        sessionDirectory,
        writtenDocumentKinds: WRITTEN_DOCUMENT_KINDS
      })
    ).toEqual(['report'])
  })
})
