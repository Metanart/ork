import { describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'
import { RequestContext } from '@mastra/core/request-context'

import { createScriptedModel } from '@/test/fixtures/scripted-model.js'

import { setProjectRules, withProjectRules } from './project-rules-instructions.js'

function createAgent(): Agent {
  return new Agent({
    id: 'rules-agent',
    name: 'Rules agent',
    instructions: withProjectRules('Do the task.'),
    model: createScriptedModel(['Done.'])
  })
}

describe('withProjectRules', () => {
  it('adds the project rules of the request to the instructions', async () => {
    const requestContext = new RequestContext()
    setProjectRules(requestContext, [
      { filePath: 'ts-general-rules.md', paths: [], text: '# TypeScript\n\n- No any.' },
      { filePath: 'testing-rules.md', paths: ['**/*.test.ts'], text: '# Testing\n\n- Fake timers.' }
    ])

    const instructions = await createAgent().getInstructions({ requestContext })

    expect(instructions).toBe(
      'Do the task.\n\nRules of the project:\n\n# TypeScript\n\n- No any.\n\n# Testing\n\n- Fake timers.'
    )
  })

  it('keeps the instructions when the request has no project rules', async () => {
    const instructions = await createAgent().getInstructions({
      requestContext: new RequestContext()
    })

    expect(instructions).toBe('Do the task.')
  })

  it('keeps the instructions when the request has an empty list of project rules', async () => {
    const requestContext = new RequestContext()
    setProjectRules(requestContext, [])

    const instructions = await createAgent().getInstructions({ requestContext })

    expect(instructions).toBe('Do the task.')
  })
})
