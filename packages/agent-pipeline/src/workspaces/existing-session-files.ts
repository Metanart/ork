import { stat } from 'node:fs/promises'
import type { RequestContext } from '@mastra/core/request-context'

import { isMissingPathError } from './is-missing-path-error.js'
import { resolveSessionFilePath } from './session-workspace.js'

async function isExistingPath(filePath: string): Promise<boolean> {
  try {
    await stat(filePath)
    return true
  } catch (error) {
    if (isMissingPathError(error)) {
      return false
    }
    throw error
  }
}

export async function listExistingSessionFiles(
  requestContext: RequestContext,
  paths: readonly string[]
): Promise<readonly string[]> {
  const existences = await Promise.all(
    paths.map((path) => isExistingPath(resolveSessionFilePath(requestContext, path)))
  )
  return paths.filter((_path, index) => existences[index] === true)
}
