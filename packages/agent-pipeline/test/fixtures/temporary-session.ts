import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { RequestContext } from '@mastra/core/request-context'

import { createSessionRequestContext, type TSessionDirectories } from '@/workspaces'

export interface ITemporarySession {
  readonly directories: TSessionDirectories
  readonly requestContext: RequestContext
  remove(): Promise<void>
}

export async function createTemporarySession(): Promise<ITemporarySession> {
  const rootDirectory = await mkdtemp(join(tmpdir(), 'agent-pipeline-session-'))
  const directories: TSessionDirectories = {
    taskFileDirectory: join(rootDirectory, 'task'),
    sessionDirectory: join(rootDirectory, 'sessions', '001-test-agent'),
    workDirectory: join(rootDirectory, 'work')
  }
  await mkdir(directories.sessionDirectory, { recursive: true })
  await mkdir(directories.workDirectory, { recursive: true })
  await mkdir(directories.taskFileDirectory, { recursive: true })
  return {
    directories,
    requestContext: createSessionRequestContext(directories),
    remove: async () => {
      await rm(rootDirectory, { recursive: true, force: true })
    }
  }
}
