import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { formatContractTemplate } from '@/contracts'
import { REPORT_TEXT } from '@/test/fixtures/contract-file-texts.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'
import { readFinishedDocumentPaths } from '@/workspaces'

import { createAgentFromPreset } from '../../create-agent-from-preset.js'
import type { TAgentPreset } from '../../types/agent-preset.types.js'
import { AGENT_DOCUMENT_KINDS } from '../../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'

const PRESET: TAgentPreset = {
  id: 'developer-agent',
  name: 'Developer',
  description: 'Writes code.',
  profile: { role: 'developer' },
  modelPath: 'anthropic/claude-opus-5-5',
  workAccess: 'read-write',
  toolNames: ['finish-document'],
  scopes: {}
}

const REPORT_PATH = '/session/report.md'

let session: ITemporarySession

beforeEach(async () => {
  session = await createTemporarySession()
})

afterEach(async () => {
  await session.remove()
})

function finishDocumentCall(path: string): TScriptedReply {
  return { toolName: 'finish-document', toolInput: { path } }
}

async function writeSessionFile(fileName: string, text: string): Promise<void> {
  await writeFile(join(session.directories.sessionDirectory, fileName), text)
}

async function readSessionFile(fileName: string): Promise<string> {
  return readFile(join(session.directories.sessionDirectory, fileName), 'utf8')
}

async function runSession(replies: readonly TScriptedReply[], preset: TAgentPreset = PRESET) {
  const prompts: string[] = []
  const agent = createAgentFromPreset(preset, createScriptedModel([...replies, 'Done.'], prompts))
  const response = await agent.generate('Write a sum function.', {
    requestContext: session.requestContext,
    maxSteps: replies.length + 1
  })
  const toolResults = response.steps.flatMap((step) =>
    step.toolResults.map((toolResult) => toolResult.payload)
  )
  return { prompts, toolResults }
}

async function finishDocument(path: string, preset: TAgentPreset = PRESET): Promise<unknown> {
  const { toolResults } = await runSession([finishDocumentCall(path)], preset)
  return toolResults.find((toolResult) => toolResult.toolName === 'finish-document')?.result
}

describe('finish-document', () => {
  it('finishes a document of the session that meets its form', async () => {
    await writeSessionFile('report.md', REPORT_TEXT)

    const result = await finishDocument(REPORT_PATH)

    expect(result).toEqual({ status: 'finished', path: REPORT_PATH })
    expect(readFinishedDocumentPaths(session.requestContext)).toEqual([REPORT_PATH])
  })

  it('finishes a document named by its path without the leading slash', async () => {
    await writeSessionFile('report.md', REPORT_TEXT)

    const result = await finishDocument('session/report.md')

    expect(result).toEqual({ status: 'finished', path: REPORT_PATH })
  })

  it('finishes a document of a kind without a form when it has text', async () => {
    await writeSessionFile('analysis.md', 'sum.ts adds two numbers.')

    const result = await finishDocument('/session/analysis.md')

    expect(result).toEqual({ status: 'finished', path: '/session/analysis.md' })
  })

  it('refuses a path that is no document the agent writes with UNKNOWN_DOCUMENT', async () => {
    const result = await finishDocument('/work/report.md')

    expect(result).toEqual({
      status: 'not-finished',
      path: '/work/report.md',
      problems: [
        {
          code: 'UNKNOWN_DOCUMENT',
          documentPaths: [
            '/session/report.md',
            '/session/handover.md',
            '/session/diagnosis.md',
            '/session/analysis.md'
          ]
        }
      ]
    })
  })

  it('refuses a document of the role that the preset does not write with UNKNOWN_DOCUMENT', async () => {
    await writeSessionFile('handover.md', 'Next: tests.')

    const result = await finishDocument('/session/handover.md', {
      ...PRESET,
      profile: { role: 'developer', documents: { writes: ['report'] } }
    })

    expect(result).toMatchObject({
      status: 'not-finished',
      problems: [{ code: 'UNKNOWN_DOCUMENT', documentPaths: ['/session/report.md'] }]
    })
  })

  it('refuses a document finished already with DOCUMENT_ALREADY_FINISHED', async () => {
    await writeSessionFile('report.md', REPORT_TEXT)

    const { toolResults } = await runSession([
      finishDocumentCall(REPORT_PATH),
      finishDocumentCall(REPORT_PATH)
    ])

    expect(toolResults[1]?.result).toEqual({
      status: 'not-finished',
      path: REPORT_PATH,
      problems: [{ code: 'DOCUMENT_ALREADY_FINISHED' }]
    })
  })

  it('refuses a document without a file with DOCUMENT_MISSING', async () => {
    const result = await finishDocument(REPORT_PATH)

    expect(result).toMatchObject({ problems: [{ code: 'DOCUMENT_MISSING' }] })
  })

  it('refuses a document without text with DOCUMENT_EMPTY', async () => {
    await writeSessionFile('report.md', '\n   \n')

    const result = await finishDocument(REPORT_PATH)

    expect(result).toMatchObject({ problems: [{ code: 'DOCUMENT_EMPTY' }] })
  })

  it('names every section of the form the document lacks with SECTION_MISSING', async () => {
    await writeSessionFile('report.md', '## Changes\n\nsum.ts: added sum.\n')

    const result = await finishDocument(REPORT_PATH)

    expect(result).toMatchObject({
      problems: [
        { code: 'SECTION_MISSING', heading: 'Decisions' },
        { code: 'SECTION_MISSING', heading: 'Open questions' }
      ]
    })
  })

  it('names every section left empty or as its guidance with SECTION_EMPTY', async () => {
    const template = formatContractTemplate(AGENT_DOCUMENT_KINDS.report.form)
    await writeSessionFile('report.md', template.replace('What you changed, file by file.', ''))

    const result = await finishDocument(REPORT_PATH)

    expect(result).toMatchObject({
      problems: [
        { code: 'SECTION_EMPTY', heading: 'Changes' },
        { code: 'SECTION_EMPTY', heading: 'Decisions' },
        { code: 'SECTION_EMPTY', heading: 'Open questions' }
      ]
    })
  })

  it('refuses a document longer than its form allows with DOCUMENT_TOO_LONG', async () => {
    const { maxCharacterCount } = AGENT_DOCUMENT_KINDS.report.form
    await writeSessionFile('report.md', REPORT_TEXT.padEnd(maxCharacterCount + 1, '.'))

    const result = await finishDocument(REPORT_PATH)

    expect(result).toMatchObject({
      problems: [
        {
          code: 'DOCUMENT_TOO_LONG',
          characterCount: maxCharacterCount + 1,
          maxCharacterCount
        }
      ]
    })
  })

  it('refuses a document with a "Not covered" section with NOT_COVERED_SECTION_PRESENT', async () => {
    await writeSessionFile('report.md', `${REPORT_TEXT}\n## Not covered\n\nNegative numbers.\n`)

    const result = await finishDocument(REPORT_PATH)

    expect(result).toMatchObject({ problems: [{ code: 'NOT_COVERED_SECTION_PRESENT' }] })
  })

  it('leaves a document with problems unfinished', async () => {
    await writeSessionFile('report.md', '## Changes\n\nsum.ts: added sum.\n')

    await finishDocument(REPORT_PATH)

    expect(readFinishedDocumentPaths(session.requestContext)).toEqual([])
  })
})

describe('finishing a document marked unfinished', () => {
  const UNFINISHED_MARK =
    '> **Unfinished.** Its author was stopped before finishing this document. Its "Not covered" section, if it has one, lists what is missing.'

  async function closeWithDocument(text: string): Promise<void> {
    await writeSessionFile('report.md', text)
    await runSession([])
  }

  it('removes the mark that an earlier close of the session left', async () => {
    await closeWithDocument(REPORT_TEXT)
    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${REPORT_TEXT}`)

    const result = await finishDocument(REPORT_PATH)

    expect(result).toEqual({ status: 'finished', path: REPORT_PATH })
    expect(readFinishedDocumentPaths(session.requestContext)).toEqual([REPORT_PATH])
    await expect(readSessionFile('report.md')).resolves.toBe(REPORT_TEXT)
  })

  it('judges the form of the document without the mark', async () => {
    const { maxCharacterCount } = AGENT_DOCUMENT_KINDS.report.form
    const fullText = REPORT_TEXT.padEnd(maxCharacterCount, '.')
    await closeWithDocument(fullText)

    const result = await finishDocument(REPORT_PATH)

    expect(result).toEqual({ status: 'finished', path: REPORT_PATH })
    await expect(readSessionFile('report.md')).resolves.toBe(fullText)
  })

  it('names the length of the document without the mark with DOCUMENT_TOO_LONG', async () => {
    const { maxCharacterCount } = AGENT_DOCUMENT_KINDS.report.form
    await closeWithDocument(REPORT_TEXT.padEnd(maxCharacterCount + 1, '.'))

    const result = await finishDocument(REPORT_PATH)

    expect(result).toMatchObject({
      problems: [
        { code: 'DOCUMENT_TOO_LONG', characterCount: maxCharacterCount + 1, maxCharacterCount }
      ]
    })
  })

  it('keeps the mark on a document it does not finish', async () => {
    const draftText = '## Changes\n\nsum.ts: started sum.\n'
    await closeWithDocument(draftText)

    await finishDocument(REPORT_PATH)

    await expect(readSessionFile('report.md')).resolves.toBe(`${UNFINISHED_MARK}\n\n${draftText}`)
  })

  it('leaves a document without the mark at its top as it is', async () => {
    const quotingText = `${REPORT_TEXT}\n${UNFINISHED_MARK}\n`
    await writeSessionFile('report.md', quotingText)

    await finishDocument(REPORT_PATH)

    await expect(readSessionFile('report.md')).resolves.toBe(quotingText)
  })
})

describe('a document the agent finished', () => {
  const readReportCall: TScriptedReply = {
    toolName: 'mastra_workspace_read_file',
    toolInput: { path: REPORT_PATH }
  }

  async function runAfterFinishing(replies: readonly TScriptedReply[]) {
    await writeSessionFile('report.md', REPORT_TEXT)
    const { prompts } = await runSession([
      finishDocumentCall(REPORT_PATH),
      readReportCall,
      ...replies
    ])
    return { lastPrompt: prompts.at(-1) ?? '' }
  }

  it('refuses to be written by the agent with DOCUMENT_FINISHED', async () => {
    const { lastPrompt } = await runAfterFinishing([
      {
        toolName: 'mastra_workspace_write_file',
        toolInput: { path: REPORT_PATH, content: 'Changed.' }
      }
    ])

    expect(lastPrompt).toContain('DOCUMENT_FINISHED')
    await expect(readSessionFile('report.md')).resolves.toBe(REPORT_TEXT)
  })

  it('refuses to be edited by the agent with DOCUMENT_FINISHED', async () => {
    const { lastPrompt } = await runAfterFinishing([
      {
        toolName: 'mastra_workspace_edit_file',
        toolInput: { path: REPORT_PATH, old_string: 'added sum', new_string: 'removed sum' }
      }
    ])

    expect(lastPrompt).toContain('DOCUMENT_FINISHED')
    await expect(readSessionFile('report.md')).resolves.toBe(REPORT_TEXT)
  })

  it('refuses to be deleted by the agent with DOCUMENT_FINISHED', async () => {
    const { lastPrompt } = await runAfterFinishing([
      { toolName: 'mastra_workspace_delete', toolInput: { path: REPORT_PATH } }
    ])

    expect(lastPrompt).toContain('DOCUMENT_FINISHED')
    await expect(readSessionFile('report.md')).resolves.toBe(REPORT_TEXT)
  })

  it('refuses to be deleted by the agent with the folder of the session', async () => {
    const { lastPrompt } = await runAfterFinishing([
      { toolName: 'mastra_workspace_delete', toolInput: { path: '/session', recursive: true } }
    ])

    expect(lastPrompt).toContain('DOCUMENT_FINISHED')
    await expect(readSessionFile('report.md')).resolves.toBe(REPORT_TEXT)
  })

  it('leaves the other files of the session writable by the agent', async () => {
    await runAfterFinishing([
      {
        toolName: 'mastra_workspace_write_file',
        toolInput: { path: '/session/notes.md', content: 'Next: tests.' }
      }
    ])

    await expect(readSessionFile('notes.md')).resolves.toBe('Next: tests.')
  })
})
