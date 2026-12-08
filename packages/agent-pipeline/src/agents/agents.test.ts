import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { formatContractTemplate } from '@/contracts'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'

import { agents } from './agents.js'

import { AGENT_DOCUMENT_KINDS } from '../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'

let session: ITemporarySession

beforeEach(async () => {
  session = await createTemporarySession()
})

afterEach(async () => {
  await session.remove()
})

describe('agents', () => {
  it('holds the developer and the reviewer by their ids', () => {
    expect(Object.keys(agents).sort()).toEqual(['developer-agent', 'reviewer-agent'])
    expect(agents['developer-agent']?.name).toBe('Developer')
    expect(agents['reviewer-agent']?.name).toBe('Reviewer')
  })

  it('gives the developer the forms of the report and the handover', async () => {
    const instructions = await agents['developer-agent']?.getInstructions()

    expect(instructions).toContain(formatContractTemplate(AGENT_DOCUMENT_KINDS.report.form))
    expect(instructions).toContain(formatContractTemplate(AGENT_DOCUMENT_KINDS.handover.form))
  })

  it('gives the reviewer the form of the findings', async () => {
    const instructions = await agents['reviewer-agent']?.getInstructions()

    expect(instructions).toContain(formatContractTemplate(AGENT_DOCUMENT_KINDS.findings.form))
  })

  it.each(['developer-agent', 'reviewer-agent'])(
    'gives the %s the tool that finishes its documents',
    async (agentId) => {
      const tools = await agents[agentId]?.listTools()

      expect(Object.keys(tools ?? {})).toContain('finish-document')
    }
  )

  it('gives the reviewer the tool that submits its verdict', async () => {
    const tools = await agents['reviewer-agent']?.listTools()

    expect(Object.keys(tools ?? {})).toContain('submit-verdict')
  })

  it('keeps the tool that submits a verdict from the developer', async () => {
    const tools = await agents['developer-agent']?.listTools()

    expect(Object.keys(tools ?? {})).toEqual(['finish-document'])
  })

  it('lets the developer write the work', async () => {
    const workspace = await agents['developer-agent']?.getWorkspace({
      requestContext: session.requestContext
    })

    await workspace?.filesystem?.writeFile('/work/sum.ts', 'export const sum = 1')

    const work = await readFile(join(session.directories.workDirectory, 'sum.ts'), 'utf8')
    expect(work).toBe('export const sum = 1')
  })

  it('keeps the reviewer from writing the work', async () => {
    const workspace = await agents['reviewer-agent']?.getWorkspace({
      requestContext: session.requestContext
    })

    await expect(
      workspace?.filesystem?.writeFile('/work/sum.ts', 'export const sum = 1')
    ).rejects.toMatchObject({ code: 'EACCES' })
  })
})
