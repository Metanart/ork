import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RequestContext } from '@mastra/core/request-context'

import { setProjectRules } from '@/rules'
import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import {
  createScriptedModel,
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
