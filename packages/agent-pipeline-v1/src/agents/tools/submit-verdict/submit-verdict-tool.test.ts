import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { REVIEW_TEXT } from '@/test/fixtures/contract-file-texts.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'
import { readSessionVerdict, type TSessionVerdict } from '@/workspaces'

import { createAgentFromPreset } from '../../create-agent-from-preset.js'
import type { TAgentPreset } from '../../types/agent-preset.types.js'

const PRESET: TAgentPreset = {
  id: 'reviewer-agent',
  name: 'Reviewer',
  description: 'Reviews code.',
  profile: { role: 'reviewer' },
  modelPath: 'anthropic/claude-haiku-5-5',
  workAccess: 'read-only',
  toolNames: ['finish-document', 'submit-verdict'],
  scopes: {}
}

const FINDINGS_PATH = '/session/findings.md'

const NO_FINDINGS_TEXT = '## Findings\n\nNone.\n'

const FINISH_FINDINGS_CALL: TScriptedReply = {
  toolName: 'finish-document',
  toolInput: { path: FINDINGS_PATH }
}

let session: ITemporarySession

beforeEach(async () => {
  session = await createTemporarySession()
})

afterEach(async () => {
  await session.remove()
})

function submitVerdictCall(verdict: TSessionVerdict): TScriptedReply {
  return { toolName: 'submit-verdict', toolInput: { verdict } }
}

async function writeFindings(text: string): Promise<void> {
  await writeFile(join(session.directories.sessionDirectory, 'findings.md'), text)
}

async function runSession(replies: readonly TScriptedReply[]): Promise<readonly unknown[]> {
  const agent = createAgentFromPreset(PRESET, createScriptedModel([...replies, 'Done.']))
  const response = await agent.generate('Review the sum function.', {
    requestContext: session.requestContext,
    maxSteps: replies.length + 1
  })
  return response.steps.flatMap((step) =>
    step.toolResults
      .map((toolResult) => toolResult.payload)
      .filter((payload) => payload.toolName === 'submit-verdict')
      .map((payload) => payload.result)
  )
}

async function submitVerdictOnFinishedFindings(
  findingsText: string,
  verdict: TSessionVerdict
): Promise<unknown> {
  await writeFindings(findingsText)
  const results = await runSession([FINISH_FINDINGS_CALL, submitVerdictCall(verdict)])
  return results[0]
}

describe('submit-verdict', () => {
  it('submits approve on findings that hold none', async () => {
    const result = await submitVerdictOnFinishedFindings(NO_FINDINGS_TEXT, 'approve')

    expect(result).toEqual({ status: 'submitted', verdict: 'approve' })
    expect(readSessionVerdict(session.requestContext)).toBe('approve')
  })

  it.each(['None', 'none', 'NONE.', '  None.  '])(
    'reads findings written as "%s" as holding none',
    async (noFindings) => {
      const result = await submitVerdictOnFinishedFindings(
        `## Findings\n\n${noFindings}\n`,
        'approve'
      )

      expect(result).toEqual({ status: 'submitted', verdict: 'approve' })
    }
  )

  it('submits request-changes on findings that hold findings', async () => {
    const result = await submitVerdictOnFinishedFindings(REVIEW_TEXT, 'request-changes')

    expect(result).toEqual({ status: 'submitted', verdict: 'request-changes' })
    expect(readSessionVerdict(session.requestContext)).toBe('request-changes')
  })

  it('refuses request-changes on findings that hold none with REQUEST_CHANGES_WITHOUT_FINDINGS', async () => {
    const result = await submitVerdictOnFinishedFindings(NO_FINDINGS_TEXT, 'request-changes')

    expect(result).toEqual({
      status: 'not-submitted',
      verdict: 'request-changes',
      problems: [{ code: 'REQUEST_CHANGES_WITHOUT_FINDINGS', path: FINDINGS_PATH }]
    })
    expect(readSessionVerdict(session.requestContext)).toBeUndefined()
  })

  it.each(['None', 'none', 'NONE.', '  None.  '])(
    'refuses request-changes on findings written as "%s" with REQUEST_CHANGES_WITHOUT_FINDINGS',
    async (noFindings) => {
      const result = await submitVerdictOnFinishedFindings(
        `## Findings\n\n${noFindings}\n`,
        'request-changes'
      )

      expect(result).toMatchObject({ problems: [{ code: 'REQUEST_CHANGES_WITHOUT_FINDINGS' }] })
    }
  )

  it('submits request-changes on findings that only start with "None"', async () => {
    const result = await submitVerdictOnFinishedFindings(
      '## Findings\n\nNone. But sum.ts has no test for negatives.\n',
      'request-changes'
    )

    expect(result).toEqual({ status: 'submitted', verdict: 'request-changes' })
  })

  it('refuses a verdict on findings not finished with FINDINGS_NOT_FINISHED', async () => {
    await writeFindings(REVIEW_TEXT)

    const [result] = await runSession([submitVerdictCall('request-changes')])

    expect(result).toEqual({
      status: 'not-submitted',
      verdict: 'request-changes',
      problems: [{ code: 'FINDINGS_NOT_FINISHED', path: FINDINGS_PATH }]
    })
    expect(readSessionVerdict(session.requestContext)).toBeUndefined()
  })

  it('refuses a second verdict with VERDICT_ALREADY_SUBMITTED', async () => {
    await writeFindings(NO_FINDINGS_TEXT)

    const results = await runSession([
      FINISH_FINDINGS_CALL,
      submitVerdictCall('approve'),
      submitVerdictCall('request-changes')
    ])

    expect(results[1]).toEqual({
      status: 'not-submitted',
      verdict: 'request-changes',
      problems: [{ code: 'VERDICT_ALREADY_SUBMITTED', submittedVerdict: 'approve' }]
    })
    expect(readSessionVerdict(session.requestContext)).toBe('approve')
  })

  it('refuses approve on findings that hold findings with APPROVE_WITH_FINDINGS', async () => {
    const result = await submitVerdictOnFinishedFindings(REVIEW_TEXT, 'approve')

    expect(result).toEqual({
      status: 'not-submitted',
      verdict: 'approve',
      problems: [{ code: 'APPROVE_WITH_FINDINGS', path: FINDINGS_PATH }]
    })
    expect(readSessionVerdict(session.requestContext)).toBeUndefined()
  })

  it('refuses approve on findings that only start with "None" with APPROVE_WITH_FINDINGS', async () => {
    const result = await submitVerdictOnFinishedFindings(
      '## Findings\n\nNone. But sum.ts has no test for negatives.\n',
      'approve'
    )

    expect(result).toMatchObject({ problems: [{ code: 'APPROVE_WITH_FINDINGS' }] })
  })
})
