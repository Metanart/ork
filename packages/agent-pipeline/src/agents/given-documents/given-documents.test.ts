import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { useTemporaryDirectories } from '../test-fixtures/temporary-directory.js'

import { resolveGivenDocumentsDirectory } from './given-document-paths.js'
import { openGivenDocuments } from './open-given-documents.js'
import { readGivenDocumentNames } from './read-given-document-names.js'

const REPORT_TEXT = 'The report of the developer.'
const FINDINGS_TEXT = 'The findings of the reviewer.'

const createTemporaryDirectory = useTemporaryDirectories()

type TGivenFiles = {
  readonly sessionDirectory: string
  readonly reportPath: string
  readonly findingsPath: string
  readonly anotherReportPath: string
  readonly missingPath: string
}

async function writeGivenFiles(): Promise<TGivenFiles> {
  const temporaryDirectory = await createTemporaryDirectory()
  const developerDirectory = join(temporaryDirectory, 'developer')
  const reviewerDirectory = join(temporaryDirectory, 'reviewer')
  await mkdir(developerDirectory)
  await mkdir(reviewerDirectory)
  const givenFiles: TGivenFiles = {
    sessionDirectory: join(temporaryDirectory, 'tasks', 'session'),
    reportPath: join(developerDirectory, 'report.md'),
    findingsPath: join(reviewerDirectory, 'findings.md'),
    anotherReportPath: join(reviewerDirectory, 'Report.md'),
    missingPath: join(developerDirectory, 'handover.md')
  }
  await writeFile(givenFiles.reportPath, REPORT_TEXT)
  await writeFile(givenFiles.findingsPath, FINDINGS_TEXT)
  await writeFile(givenFiles.anotherReportPath, 'Another report.')
  return givenFiles
}

async function isThere(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

describe('openGivenDocuments', () => {
  it('copies each given document into the folder of the session', async () => {
    const { sessionDirectory, reportPath, findingsPath } = await writeGivenFiles()

    await openGivenDocuments({ sessionDirectory, givenDocumentPaths: [reportPath, findingsPath] })

    const givenDocumentsDirectory = resolveGivenDocumentsDirectory(sessionDirectory)
    expect({
      report: await readFile(join(givenDocumentsDirectory, 'report.md'), 'utf8'),
      findings: await readFile(join(givenDocumentsDirectory, 'findings.md'), 'utf8')
    }).toEqual({ report: REPORT_TEXT, findings: FINDINGS_TEXT })
  })

  it('keeps the text of the copy when the given file changes later', async () => {
    const { sessionDirectory, reportPath } = await writeGivenFiles()
    await openGivenDocuments({ sessionDirectory, givenDocumentPaths: [reportPath] })

    await writeFile(reportPath, 'The report was changed.')

    expect(
      await readFile(join(resolveGivenDocumentsDirectory(sessionDirectory), 'report.md'), 'utf8')
    ).toBe(REPORT_TEXT)
  })

  it('refuses a given document that is not there', async () => {
    const { sessionDirectory, reportPath, missingPath } = await writeGivenFiles()

    await expect(
      openGivenDocuments({ sessionDirectory, givenDocumentPaths: [reportPath, missingPath] })
    ).rejects.toMatchObject({
      code: 'GIVEN_DOCUMENT_MISSING',
      details: { givenDocumentPath: missingPath }
    })
  })

  it('copies nothing when a given document is not there', async () => {
    const { sessionDirectory, reportPath, missingPath } = await writeGivenFiles()

    await openGivenDocuments({
      sessionDirectory,
      givenDocumentPaths: [reportPath, missingPath]
    }).catch(() => undefined)

    expect(await isThere(sessionDirectory)).toBe(false)
  })

  it('refuses two given documents with one file name', async () => {
    const { sessionDirectory, reportPath, anotherReportPath } = await writeGivenFiles()

    await expect(
      openGivenDocuments({
        sessionDirectory,
        givenDocumentPaths: [reportPath, anotherReportPath]
      })
    ).rejects.toMatchObject({
      code: 'GIVEN_DOCUMENT_NAME_TAKEN',
      details: { givenDocumentPath: anotherReportPath }
    })
  })

  it('copies nothing when two given documents have one file name', async () => {
    const { sessionDirectory, reportPath, anotherReportPath } = await writeGivenFiles()

    await openGivenDocuments({
      sessionDirectory,
      givenDocumentPaths: [reportPath, anotherReportPath]
    }).catch(() => undefined)

    expect(await isThere(sessionDirectory)).toBe(false)
  })
})

describe('readGivenDocumentNames', () => {
  it('names the given documents of the session in the order of their names', async () => {
    const { sessionDirectory, reportPath, findingsPath } = await writeGivenFiles()
    await openGivenDocuments({ sessionDirectory, givenDocumentPaths: [reportPath, findingsPath] })

    expect(await readGivenDocumentNames(sessionDirectory)).toEqual(['findings.md', 'report.md'])
  })

  it('names no given document for a session that was given none', async () => {
    const { sessionDirectory } = await writeGivenFiles()
    await openGivenDocuments({ sessionDirectory, givenDocumentPaths: [] })

    expect(await readGivenDocumentNames(sessionDirectory)).toEqual([])
  })

  it('names no given document for a session that was never opened', async () => {
    const { sessionDirectory } = await writeGivenFiles()

    expect(await readGivenDocumentNames(sessionDirectory)).toEqual([])
  })
})
