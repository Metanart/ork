import { z } from 'zod'
import { createTool } from '@mastra/core/tools'

import type { IScriptedToolCall } from './scripted-model.js'

export const noteTool = createTool({
  id: 'noteTool',
  description: 'Takes a note.',
  inputSchema: z.object({ note: z.string() }),
  execute: async () => ({ isNoted: true })
})

export const noteToolCall: IScriptedToolCall = {
  toolName: 'noteTool',
  toolInput: { note: 'A note.' }
}
