import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { noteTool, noteToolCall } from '@/test/fixtures/note-tool.js'
import { createScriptedModel } from '@/test/fixtures/scripted-model.js'
import {
  createTemporarySession,
  type ITemporarySession
} from '@/test/fixtures/temporary-session.js'

import { createAgentFromPreset } from '../create-agent-from-preset.js'

import { DEVELOPER_AGENT_PRESET } from './developer-agent-preset.js'

const CHECKPOINT_REMINDER =
  'Update your handover at /session/handover.md now: what is done, what is in progress, the next steps and the open questions. Do not finish it with finish-document: a finished document can no longer be changed, and the session goes on.'

let session: ITemporarySession

beforeEach(async () => {
  session = await createTemporarySession()
})

afterEach(async () => {
  await session.remove()
})

describe('DEVELOPER_AGENT_PRESET', () => {
  it('reminds the developer to update its handover after every 8 steps', async () => {
    const prompts: string[] = []
    const agent = createAgentFromPreset(
      DEVELOPER_AGENT_PRESET,
      createScriptedModel([...Array.from({ length: 16 }, () => noteToolCall), 'Done.'], prompts)
    )

    await agent.generate('Write a sum function.', {
      toolsets: { test: { noteTool } },
      requestContext: session.requestContext
    })

    const reminderCounts = prompts.map((prompt) => prompt.split(CHECKPOINT_REMINDER).length - 1)
    expect(reminderCounts).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 2])
  })
})
