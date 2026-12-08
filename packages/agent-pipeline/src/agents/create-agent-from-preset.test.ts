import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { RequestContext } from '@mastra/core/request-context'
import { createTool } from '@mastra/core/tools'

import { setProjectRules } from '@/rules'
import { REPORT_TEXT } from '@/test/fixtures/contract-file-texts.js'
import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import {
  createScriptedModel,
  FAILING_REPLY,
  HANGING_REPLY,
  type TScriptedReply
} from '@/test/fixtures/scripted-model.js'
import { stubSessionTimeout } from '@/test/fixtures/session-timeout.js'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'

import { AgentPresetError } from './agent-preset-error.js'
import { createAgentFromPreset } from './create-agent-from-preset.js'

import type { TAgentPreset } from './types/agent-preset.types.js'
import { AGENT_ROLES } from './types/base/agent-role.js'
import type { TAgentLimitRule } from './types/parts/agent-limit-rule.types.js'

const STOP_WARNING_TEXT = 'You are close to the limit of this session.'

const PRESET: TAgentPreset = {
  id: 'developer-agent',
  name: 'Developer',
  description: 'Writes code.',
  profile: { role: 'developer' },
  modelPath: 'anthropic/claude-opus-5-5',
  workAccess: 'read-write',
  instructions: 'Write tests first.',
  stopWarningText: STOP_WARNING_TEXT,
  scopes: {}
}

const STEP_COUNT_RULE: TAgentLimitRule<'session'> = {
  limit: 'nested-scope-count',
  maximum: 10,
  mode: 'stop',
  effect: 'end-after-current',
  handlers: {}
}

let session: ITemporarySession

beforeEach(async () => {
  session = await createTemporarySession()
})

afterEach(async () => {
  vi.restoreAllMocks()
  await session.remove()
})

function withSessionRules(...limitRules: readonly TAgentLimitRule<'session'>[]): TAgentPreset {
  return { ...PRESET, scopes: { session: { limitRules } } }
}

async function runSession(preset: TAgentPreset, replies: readonly TScriptedReply[]) {
  const prompts: string[] = []
  const agent = createAgentFromPreset(preset, createScriptedModel(replies, prompts))
  const response = await agent.generate('Write a sum function.', {
    toolsets: { test: { noteTool } },
    requestContext: session.requestContext
  })
  return { prompts, tripwire: response.tripwire }
}

function countStopWarnings(prompt: string | undefined): number {
  return (prompt ?? '').split(STOP_WARNING_TEXT).length - 1
}

describe('createAgentFromPreset', () => {
  it('names the agent by the preset', () => {
    const agent = createAgentFromPreset(PRESET)

    expect(agent.id).toBe('developer-agent')
    expect(agent.name).toBe('Developer')
  })

  it('gives the agent its profile and the instructions of the preset', async () => {
    const instructions = await createAgentFromPreset(PRESET).getInstructions()

    expect(instructions).toBe(`Role: developer. ${AGENT_ROLES.developer}\n\nWrite tests first.`)
  })

  it('adds the project rules of the request to the instructions', async () => {
    const requestContext = new RequestContext()
    setProjectRules(requestContext, [
      { filePath: 'ts-general-rules.md', paths: [], text: '# TypeScript General Rules' }
    ])

    const instructions = await createAgentFromPreset(PRESET).getInstructions({ requestContext })

    expect(instructions).toContain('Rules of the project:\n\n# TypeScript General Rules')
  })

  it('lets an agent with write access change the work', async () => {
    const agent = createAgentFromPreset(PRESET)
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await workspace?.filesystem?.writeFile('/work/sum.ts', 'export const sum = 1')

    const work = await readFile(join(session.directories.workDirectory, 'sum.ts'), 'utf8')
    expect(work).toBe('export const sum = 1')
  })

  it('does not let an agent with read access change the work', async () => {
    const agent = createAgentFromPreset({ ...PRESET, workAccess: 'read-only' })
    const workspace = await agent.getWorkspace({ requestContext: session.requestContext })

    await expect(
      workspace?.filesystem?.writeFile('/work/sum.ts', 'Changed.')
    ).rejects.toMatchObject({ code: 'EACCES' })
  })

  it('asks the model for the effort and the prompt cache of the session in every step', async () => {
    const providerOptions: unknown[] = []
    const agent = createAgentFromPreset(
      {
        ...PRESET,
        scopes: { session: { settings: { effort: 'xhigh', promptCacheLifetimeMinutes: 60 } } }
      },
      createScriptedModel([noteToolCall, 'Done.'], [], providerOptions)
    )

    await agent.generate('Write a sum function.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    const request = expect.objectContaining({
      anthropic: expect.objectContaining({
        effort: 'xhigh',
        cacheControl: { type: 'ephemeral', ttl: '1h' }
      })
    })
    expect(providerOptions).toEqual([request, request])
  })

  it('limits the output of the model in every step', async () => {
    const maxOutputTokens: (number | undefined)[] = []
    const agent = createAgentFromPreset(
      {
        ...PRESET,
        scopes: {
          step: {
            limitRules: [
              {
                limit: 'output-token-count',
                maximum: 2_000,
                mode: 'stop',
                effect: 'truncate-current',
                handlers: {}
              }
            ]
          }
        }
      },
      createScriptedModel([noteToolCall, 'Done.'], [], [], maxOutputTokens)
    )

    await agent.generate('Write a sum function.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    expect(maxOutputTokens).toEqual([2_000, 2_000])
  })

  it('ends the session after the step that reaches the step count limit', async () => {
    const { prompts } = await runSession(withSessionRules({ ...STEP_COUNT_RULE, maximum: 3 }), [
      noteToolCall
    ])

    expect(prompts).toHaveLength(3)
  })

  it('warns the agent before the stop at the warning threshold of a rule', async () => {
    const { prompts } = await runSession(
      withSessionRules({
        ...STEP_COUNT_RULE,
        maximum: 4,
        warningThreshold: 2,
        handlers: { execution: ['warn-before-stop'] }
      }),
      [noteToolCall]
    )

    expect(countStopWarnings(prompts[1])).toBe(0)
    expect(countStopWarnings(prompts[2])).toBe(1)
  })

  it('ends the session after the step that reaches the token count limit', async () => {
    const { prompts, tripwire } = await runSession(
      withSessionRules({ ...STEP_COUNT_RULE, limit: 'token-count', maximum: 60 }),
      [noteToolCall]
    )

    expect(prompts).toHaveLength(2)
    expect(tripwire?.processorId).toBe('token-limit')
  })

  it('interrupts the session that reaches the duration limit', async () => {
    const timeout = stubSessionTimeout()
    const prompts: string[] = []
    const agent = createAgentFromPreset(
      withSessionRules({
        ...STEP_COUNT_RULE,
        limit: 'duration',
        maximum: 5_000,
        effect: 'interrupt-current'
      }),
      createScriptedModel([HANGING_REPLY], prompts)
    )

    const generation = agent.generate('Write a sum function.', {
      requestContext: session.requestContext
    })
    await vi.waitFor(() => {
      expect(prompts).toHaveLength(1)
    })
    timeout.expire()
    const response = await generation

    expect(response.finishReason).toBe('aborted')
    expect(new Set(timeout.requestedDurations)).toEqual(new Set([5_000]))
  })

  it('refuses a preset that the runtime cannot apply', () => {
    expect(() =>
      createAgentFromPreset({ ...PRESET, toolNames: ['mastra_workspace_read_file'] })
    ).toThrow(AgentPresetError)
  })
})

describe('closing a session', () => {
  const UNFINISHED_MARK =
    '> **Unfinished.** Its author was stopped before finishing this document. Its "Not covered" section, if it has one, lists what is missing.'

  const DRAFT_TEXT = '## Changes\n\nsum.ts: started sum.\n'

  const failingTool = createTool({
    id: 'failingTool',
    description: 'Fails.',
    inputSchema: z.object({ note: z.string() }),
    execute: async () => {
      throw new Error('The tool failed')
    }
  })

  async function writeSessionFile(fileName: string, text: string): Promise<void> {
    await writeFile(join(session.directories.sessionDirectory, fileName), text)
  }

  async function readSessionFile(fileName: string): Promise<string> {
    return readFile(join(session.directories.sessionDirectory, fileName), 'utf8')
  }

  async function closeSession(
    replies: readonly TScriptedReply[],
    preset: TAgentPreset = withSessionRules(STEP_COUNT_RULE)
  ) {
    const agent = createAgentFromPreset(preset, createScriptedModel(replies))
    return agent.generate('Write a sum function.', {
      toolsets: { test: { noteTool, failingTool } },
      requestContext: session.requestContext
    })
  }

  it('marks an unfinished document at its top when the session ends', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)

    await closeSession(['Done.'])

    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${DRAFT_TEXT}`)
  })

  it('marks an unfinished document when the session reaches the step count limit', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)

    await closeSession([noteToolCall], withSessionRules({ ...STEP_COUNT_RULE, maximum: 2 }))

    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${DRAFT_TEXT}`)
  })

  it('marks an unfinished document when the session reaches the token count limit', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)

    const response = await closeSession(
      [noteToolCall],
      withSessionRules({ ...STEP_COUNT_RULE, limit: 'token-count', maximum: 60 })
    )

    expect(response.tripwire?.processorId).toBe('token-limit')
    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${DRAFT_TEXT}`)
  })

  it('marks an unfinished document when the session reaches the duration limit', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)
    const timeout = stubSessionTimeout()
    const prompts: string[] = []
    const agent = createAgentFromPreset(
      withSessionRules({
        ...STEP_COUNT_RULE,
        limit: 'duration',
        maximum: 5_000,
        effect: 'interrupt-current'
      }),
      createScriptedModel([HANGING_REPLY], prompts)
    )

    const generation = agent.generate('Write a sum function.', {
      requestContext: session.requestContext
    })
    await vi.waitFor(() => {
      expect(prompts).toHaveLength(1)
    })
    timeout.expire()
    const response = await generation

    expect(response.finishReason).toBe('aborted')
    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${DRAFT_TEXT}`)
  })

  it('marks an unfinished document when the model fails', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)

    await expect(closeSession([FAILING_REPLY])).rejects.toThrow('The scripted model failed')

    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${DRAFT_TEXT}`)
  })

  it('marks an unfinished document when the session ends after a tool fails', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)

    await closeSession([{ toolName: 'failingTool', toolInput: { note: 'A note.' } }, 'Done.'])

    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${DRAFT_TEXT}`)
  })

  it('marks every unfinished document the agent writes', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)
    await writeSessionFile('analysis.md', 'The sum is missing.\n')

    await closeSession(['Done.'])

    expect(await readSessionFile('analysis.md')).toBe(`${UNFINISHED_MARK}\n\nThe sum is missing.\n`)
  })

  it('leaves a finished document as it is', async () => {
    await writeSessionFile('report.md', REPORT_TEXT)

    await closeSession(
      [{ toolName: 'finish-document', toolInput: { path: '/session/report.md' } }, 'Done.'],
      { ...withSessionRules(STEP_COUNT_RULE), toolNames: ['finish-document'] }
    )

    expect(await readSessionFile('report.md')).toBe(REPORT_TEXT)
  })

  it('does not create a document the agent did not write', async () => {
    await closeSession(['Done.'])

    expect(await readdir(session.directories.sessionDirectory)).toEqual([])
  })

  it('leaves files that are not documents the agent writes as they are', async () => {
    await writeSessionFile('findings.md', DRAFT_TEXT)
    await writeSessionFile('notes.md', DRAFT_TEXT)

    await closeSession(['Done.'])

    expect(await readSessionFile('findings.md')).toBe(DRAFT_TEXT)
    expect(await readSessionFile('notes.md')).toBe(DRAFT_TEXT)
  })

  it('marks a document once when the session closes twice', async () => {
    await writeSessionFile('report.md', DRAFT_TEXT)

    await closeSession(['Done.'])
    await closeSession(['Done.'])

    expect(await readSessionFile('report.md')).toBe(`${UNFINISHED_MARK}\n\n${DRAFT_TEXT}`)
  })

  it('logs a document it cannot mark and keeps the outcome of the session', async () => {
    await mkdir(join(session.directories.sessionDirectory, 'report.md'))
    const agent = createAgentFromPreset(
      withSessionRules(STEP_COUNT_RULE),
      createScriptedModel(['Done.'])
    )
    const errorLog = vi.spyOn(agent.__getLogger(), 'error').mockReturnValue(undefined)

    const response = await agent.generate('Write a sum function.', {
      requestContext: session.requestContext
    })

    expect(response.text).toBe('Done.')
    expect(errorLog).toHaveBeenCalledWith(expect.any(String), {
      path: '/session/report.md',
      error: expect.objectContaining({ code: 'EISDIR' })
    })
  })
})
