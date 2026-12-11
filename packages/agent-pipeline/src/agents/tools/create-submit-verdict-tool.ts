import { z } from 'zod'
import { createTool, type Tool } from '@mastra/core/tools'

import type { TSubmitVerdictToolOutput } from '@metanart/agent-pipeline-builder'

import { findSessionDirectory } from '../session/session-request-context.js'
import { AGENT_VERDICTS, findAgentVerdict } from '../verdict/agent-verdicts.js'
import { submitSessionVerdict } from '../verdict/submit-session-verdict.js'

import type { TCreateSubmitVerdictToolOptions } from './agent-tools.types.js'

const NO_SESSION_PROBLEM =
  'There is no session, so there is no verdict to submit. A verdict is submitted only in a session that the pipeline opens.'
const UNKNOWN_VERDICT_PROBLEM =
  'This is not a verdict. The verdicts: ' +
  AGENT_VERDICTS.map((verdict) => '"' + verdict + '"').join(', ') +
  '.'

function findVerdictOfToolInput(toolInput: unknown): ReturnType<typeof findAgentVerdict> {
  if (typeof toolInput !== 'object' || toolInput === null || !('verdict' in toolInput)) {
    return undefined
  }
  return findAgentVerdict(toolInput.verdict)
}

export function createSubmitVerdictTool({ toolPreset }: TCreateSubmitVerdictToolOptions): Tool {
  return createTool({
    id: toolPreset.name,
    description: toolPreset.description,
    inputSchema: z.fromJSONSchema(toolPreset.inputSchema),
    outputSchema: z.fromJSONSchema(toolPreset.outputSchema),
    execute: async (toolInput, { requestContext }): Promise<TSubmitVerdictToolOutput> => {
      const sessionDirectory = findSessionDirectory(requestContext)
      if (sessionDirectory === undefined) {
        return { isSubmitted: false, problems: [NO_SESSION_PROBLEM] }
      }
      const verdict = findVerdictOfToolInput(toolInput)
      if (verdict === undefined) {
        return { isSubmitted: false, problems: [UNKNOWN_VERDICT_PROBLEM] }
      }
      return submitSessionVerdict({ sessionDirectory, verdict })
    }
  })
}
