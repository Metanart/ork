import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { RequestContext } from '@mastra/core/request-context'
import { createTool } from '@mastra/core/tools'

import { setProjectRules } from '@/rules'
import { HANDOVER_TEXT, REPORT_TEXT } from '@/test/fixtures/contract-file-texts.js'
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
import { createWaitToolCall, waitTool } from '@/test/fixtures/wait-tool.js'

import { AgentPresetError } from './runtime/agent-preset-error.js'
import { createAgentFromPreset } from './create-agent-from-preset.js'

import type { TAgentPreset } from './types/agent-preset.types.js'
import { AGENT_DOCUMENT_KINDS } from '../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'
import { AGENT_ROLES } from '../../../agent-pipeline-builder/src/agent-role/agent-role.js'
import { AGENT_STOP_MODE_WARNINGS } from '../../../agent-pipeline-builder/src/agent-stop/agent-stop.js'
import { AGENT_STOP_EFFECT_WARNINGS } from '../../../agent-pipeline-builder/src/agent-stop/agent-stop-effect.js'
import type { TAgentLimitRule } from './types/parts/agent-limit-rule.types.js'
import type { TAgentOngoingRule } from './types/parts/agent-ongoing-rule.types.js'
import { AGENT_AFTER_STOP_HANDLER_WARNINGS } from './types/relations/agent-after-stop-handler-warning.js'

const PRESET: TAgentPreset = {
  id: 'developer-agent',
  name: 'Developer',
  description: 'Writes code.',
  profile: { role: 'developer' },
  modelPath: 'anthropic/claude-opus-5-5',
  workAccess: 'read-write',
  instructions: 'Write tests first.',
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
    toolsets: { test: { noteTool, waitTool } },
    requestContext: session.requestContext
  })
  return { prompts, tripwire: response.tripwire }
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

describe('warning before the stop', () => {
  const LAST_STEP_NOTICE = 'This is your last step. Finish and close your documents now.'

  const WAIT_MILLISECONDS = 120_000

  const STEP_COUNT_RULE_AFTER_STOP: TAgentLimitRule<'session'> = {
    ...STEP_COUNT_RULE,
    handlers: { afterStop: ['start-next-from-handover'] }
  }

  const WARNED_STEP_COUNT_RULE: TAgentLimitRule<'session'> = {
    ...STEP_COUNT_RULE,
    warningThreshold: 6,
    handlers: { execution: ['warn-before-stop'], afterStop: ['start-next-from-handover'] }
  }

  const AFTER_STOP_PARAGRAPH = `At the limit, this session ${AGENT_STOP_MODE_WARNINGS.stop} ${AGENT_AFTER_STOP_HANDLER_WARNINGS['start-next-from-handover']} Complete the handover at /session/handover.md and finish it with finish-document.`

  afterEach(() => {
    vi.useRealTimers()
  })

  function countOccurrences(prompt: string | undefined, text: string): number {
    return (prompt ?? '').split(JSON.stringify(text).slice(1, -1)).length - 1
  }

  it('warns at the step threshold with the steps left, how the agent is stopped and what follows', async () => {
    const { prompts } = await runSession(withSessionRules(WARNED_STEP_COUNT_RULE), [noteToolCall])

    const situation = `About 4 steps are left in this session, and it has used 60% of its steps. ${AGENT_STOP_EFFECT_WARNINGS['end-after-current']}`
    expect(countOccurrences(prompts[5], situation)).toBe(0)
    expect(countOccurrences(prompts[6], situation)).toBe(1)
    expect(countOccurrences(prompts[6], AFTER_STOP_PARAGRAPH)).toBe(1)
  })

  it('sends the warning once', async () => {
    const { prompts } = await runSession(withSessionRules(WARNED_STEP_COUNT_RULE), [noteToolCall])

    expect(prompts).toHaveLength(10)
    expect(countOccurrences(prompts[9], AFTER_STOP_PARAGRAPH)).toBe(1)
  })

  it('warns at the token threshold with the steps the tokens left pay for', async () => {
    const { prompts } = await runSession(
      withSessionRules(
        { ...STEP_COUNT_RULE_AFTER_STOP, maximum: 20 },
        {
          ...WARNED_STEP_COUNT_RULE,
          limit: 'token-count',
          maximum: 300,
          warningThreshold: 210
        }
      ),
      [noteToolCall]
    )

    const situation = `About 3 steps are left in this session, and it has used 70% of its tokens. ${AGENT_STOP_EFFECT_WARNINGS['end-after-current']}`
    expect(countOccurrences(prompts[6], situation)).toBe(0)
    expect(countOccurrences(prompts[7], situation)).toBe(1)
  })

  it('warns at the time threshold with the steps of average length that fit in the time left', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    stubSessionTimeout()

    const { prompts } = await runSession(
      withSessionRules(
        { ...STEP_COUNT_RULE_AFTER_STOP, maximum: 20 },
        {
          ...WARNED_STEP_COUNT_RULE,
          limit: 'duration',
          maximum: 5 * WAIT_MILLISECONDS,
          warningThreshold: 3 * WAIT_MILLISECONDS,
          effect: 'interrupt-current'
        }
      ),
      [
        createWaitToolCall(WAIT_MILLISECONDS),
        createWaitToolCall(WAIT_MILLISECONDS),
        createWaitToolCall(WAIT_MILLISECONDS),
        'Done.'
      ]
    )

    const situation = `About 2 steps are left in this session, and it has used 60% of its time. ${AGENT_STOP_EFFECT_WARNINGS['interrupt-current']}`
    expect(countOccurrences(prompts[2], situation)).toBe(0)
    expect(countOccurrences(prompts[3], situation)).toBe(1)
  })

  it('gives the guidance of the unfinished documents only', async () => {
    await writeFile(join(session.directories.sessionDirectory, 'report.md'), REPORT_TEXT)
    await writeFile(
      join(session.directories.sessionDirectory, 'analysis.md'),
      'The sum is missing.\n'
    )

    const { prompts } = await runSession(
      { ...withSessionRules(WARNED_STEP_COUNT_RULE), toolNames: ['finish-document'] },
      [{ toolName: 'finish-document', toolInput: { path: '/session/report.md' } }, noteToolCall]
    )

    const unfinishedDocuments = [
      'Documents you have not finished:',
      `- /session/analysis.md: ${AGENT_DOCUMENT_KINDS.analysis.unfinishedGuidance}`
    ].join('\n')
    expect(countOccurrences(prompts[6], `${AFTER_STOP_PARAGRAPH}\n\n${unfinishedDocuments}`)).toBe(
      1
    )
    expect(countOccurrences(prompts[6], '/session/report.md: ')).toBe(0)
  })

  it('gives the guidance of the documents the agent has written and no others', async () => {
    await writeFile(join(session.directories.sessionDirectory, 'report.md'), REPORT_TEXT)

    const { prompts } = await runSession(withSessionRules(WARNED_STEP_COUNT_RULE), [noteToolCall])

    const unfinishedDocuments = [
      'Documents you have not finished:',
      `- /session/report.md: ${AGENT_DOCUMENT_KINDS.report.unfinishedGuidance}`
    ].join('\n')
    expect(countOccurrences(prompts[6], `${AFTER_STOP_PARAGRAPH}\n\n${unfinishedDocuments}`)).toBe(
      1
    )
    expect(countOccurrences(prompts[6], '/session/diagnosis.md: ')).toBe(0)
    expect(countOccurrences(prompts[6], '/session/analysis.md: ')).toBe(0)
  })

  it('gives no list of documents to an agent that has written none', async () => {
    const { prompts } = await runSession(withSessionRules(WARNED_STEP_COUNT_RULE), [noteToolCall])

    expect(countOccurrences(prompts[6], AFTER_STOP_PARAGRAPH)).toBe(1)
    expect(countOccurrences(prompts[6], 'Documents you have not finished:')).toBe(0)
  })

  it('tells the agent before its last step by the step limit', async () => {
    const { prompts } = await runSession(withSessionRules(WARNED_STEP_COUNT_RULE), [noteToolCall])

    expect(prompts).toHaveLength(10)
    expect(countOccurrences(prompts[8], LAST_STEP_NOTICE)).toBe(0)
    expect(countOccurrences(prompts[9], LAST_STEP_NOTICE)).toBe(1)
  })

  it('tells the agent once before the step that the time left is estimated to allow last', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    stubSessionTimeout()

    const { prompts } = await runSession(
      withSessionRules(
        { ...STEP_COUNT_RULE_AFTER_STOP, maximum: 20 },
        {
          ...WARNED_STEP_COUNT_RULE,
          limit: 'duration',
          maximum: 5 * WAIT_MILLISECONDS,
          warningThreshold: 3 * WAIT_MILLISECONDS,
          effect: 'interrupt-current'
        }
      ),
      [createWaitToolCall(WAIT_MILLISECONDS)]
    )

    expect(prompts).toHaveLength(20)
    expect(countOccurrences(prompts[3], LAST_STEP_NOTICE)).toBe(0)
    expect(countOccurrences(prompts[4], LAST_STEP_NOTICE)).toBe(1)
    expect(countOccurrences(prompts[19], LAST_STEP_NOTICE)).toBe(1)
  })

  it('sends the text of the rule in place of the composed warning', async () => {
    const { prompts } = await runSession(
      withSessionRules({
        ...WARNED_STEP_COUNT_RULE,
        handlers: {
          execution: [{ handler: 'warn-before-stop', text: 'Commit the migration first.' }]
        }
      }),
      [noteToolCall]
    )

    expect(countOccurrences(prompts[6], 'Commit the migration first.')).toBe(1)
    expect(countOccurrences(prompts[6], AFTER_STOP_PARAGRAPH)).toBe(0)
  })

  it('does not warn without a warning before the stop', async () => {
    const { prompts } = await runSession(withSessionRules(STEP_COUNT_RULE_AFTER_STOP), [
      noteToolCall
    ])

    expect(prompts).toHaveLength(10)
    expect(countOccurrences(prompts[9], AFTER_STOP_PARAGRAPH)).toBe(0)
    expect(countOccurrences(prompts[9], LAST_STEP_NOTICE)).toBe(0)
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

describe('reminder to update the handover', () => {
  const CHECKPOINT_REMINDER =
    'Update your handover at /session/handover.md now: what is done, what is in progress, the next steps and the open questions. Do not finish it with finish-document: a finished document can no longer be changed, and the session goes on.'

  const CHECKPOINT_RULE: TAgentOngoingRule<'session'> = {
    handler: 'update-checkpoint',
    every: { limit: 'nested-scope-count', amount: 3 }
  }

  function withCheckpointRule(...limitRules: readonly TAgentLimitRule<'session'>[]): TAgentPreset {
    return {
      ...PRESET,
      toolNames: ['finish-document'],
      scopes: { session: { limitRules, ongoingRules: [CHECKPOINT_RULE] } }
    }
  }

  function countReminders(prompt: string | undefined): number {
    return (prompt ?? '').split(CHECKPOINT_REMINDER).length - 1
  }

  it('reminds the agent after every interval of steps and not between', async () => {
    const { prompts } = await runSession(withCheckpointRule(STEP_COUNT_RULE), [noteToolCall])

    expect(prompts.map(countReminders)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3])
  })

  it('stops reminding once the handover is finished', async () => {
    await writeFile(join(session.directories.sessionDirectory, 'handover.md'), HANDOVER_TEXT)

    const { prompts } = await runSession(withCheckpointRule(STEP_COUNT_RULE), [
      noteToolCall,
      noteToolCall,
      noteToolCall,
      { toolName: 'finish-document', toolInput: { path: '/session/handover.md' } },
      noteToolCall
    ])

    expect(countReminders(prompts[3])).toBe(1)
    expect(countReminders(prompts[9])).toBe(1)
  })

  it('stops reminding once the stop warning is sent', async () => {
    const { prompts } = await runSession(
      withCheckpointRule({
        ...STEP_COUNT_RULE,
        warningThreshold: 5,
        handlers: { execution: ['warn-before-stop'], afterStop: ['start-next-from-handover'] }
      }),
      [noteToolCall]
    )

    expect(countReminders(prompts[3])).toBe(1)
    expect(countReminders(prompts[9])).toBe(1)
  })

  it('stops reminding from the step that the stop warning is sent in', async () => {
    const { prompts } = await runSession(
      withCheckpointRule({
        ...STEP_COUNT_RULE,
        warningThreshold: 6,
        handlers: { execution: ['warn-before-stop'], afterStop: ['start-next-from-handover'] }
      }),
      [noteToolCall]
    )

    expect(countReminders(prompts[5])).toBe(1)
    expect(countReminders(prompts[6])).toBe(1)
  })

  it('does not remind the agent without a rule to update the checkpoint', async () => {
    const { prompts } = await runSession(withSessionRules(STEP_COUNT_RULE), [noteToolCall])

    expect(prompts).toHaveLength(10)
    expect(countReminders(prompts[9])).toBe(0)
  })
})
