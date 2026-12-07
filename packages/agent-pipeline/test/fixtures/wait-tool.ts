import { vi } from 'vitest'
import { z } from 'zod'
import { createTool } from '@mastra/core/tools'

import type { IScriptedToolCall } from './scripted-model.js'

export const waitTool = createTool({
  id: 'waitTool',
  description: 'Lets time pass.',
  inputSchema: z.object({ milliseconds: z.number() }),
  execute: async ({ milliseconds }) => {
    vi.setSystemTime(Date.now() + milliseconds)
    return { hasWaited: true }
  }
})

export function createWaitToolCall(milliseconds: number): IScriptedToolCall {
  return { toolName: 'waitTool', toolInput: { milliseconds } }
}
