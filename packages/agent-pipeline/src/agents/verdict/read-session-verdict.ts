import { readFile } from 'node:fs/promises'

import type { TAgentVerdict } from '@metanart/agent-pipeline-builder'

import { AgentAdapterError } from '../agent-adapter-error.js'
import { isFileSystemError } from '../documents/is-file-system-error.js'

import { findAgentVerdict } from './agent-verdicts.js'
import { resolveSessionVerdictPath } from './session-verdict-path.js'

async function readVerdictText(sessionDirectory: string): Promise<string | undefined> {
  try {
    return await readFile(resolveSessionVerdictPath(sessionDirectory), 'utf8')
  } catch (error) {
    if (isFileSystemError(error, 'ENOENT')) {
      return undefined
    }
    throw error
  }
}

export async function readSessionVerdict(sessionDirectory: string): Promise<TAgentVerdict | null> {
  const verdictText = await readVerdictText(sessionDirectory)
  if (verdictText === undefined) {
    return null
  }
  const verdict = findAgentVerdict(verdictText)
  if (verdict === undefined) {
    throw new AgentAdapterError(
      'VERDICT_NOT_KNOWN',
      `The verdict of the session is "${verdictText}", and the adapter does not know such a verdict`,
      { verdictText }
    )
  }
  return verdict
}
