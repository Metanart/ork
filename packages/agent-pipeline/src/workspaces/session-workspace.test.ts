import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'
import { RequestContext } from '@mastra/core/request-context'

import { createScriptedModel } from '@/test/fixtures/scripted-model.js'

import { createSessionRequestContext, resolveSessionWorkspace } from './session-workspace.js'
import type { TSessionDirectories } from './session-workspace.types.js'

let rootDirectory: string
let directories: TSessionDirectories

beforeEach(async () => {
  rootDirectory = await mkdtemp(join(tmpdir(), 'session-workspace-'))
  const taskDirectory = join(rootDirectory, 'task')
  directories = {
    taskDirectory,
    sessionDirectory: join(taskDirectory, 'sessions', '001-logic-developer-agent'),
    workDirectory: join(taskDirectory, 'work')
  }
  await mkdir(directories.sessionDirectory, { recursive: true })
  await mkdir(directories.workDirectory, { recursive: true })
})

afterEach(async () => {
  await rm(rootDirectory, { recursive: true, force: true })
})

async function openWorkspace(workAccess: 'read-write' | 'read-only') {
  const workspace = await resolveSessionWorkspace(workAccess)({
    requestContext: createSessionRequestContext(directories)
  })
  const { filesystem } = workspace
  if (!filesystem) {
    throw new Error('The session workspace has no filesystem')
  }
  return filesystem
}

describe('resolveSessionWorkspace', () => {
  it('reads the files of the task under /task', async () => {
    await writeFile(join(directories.taskDirectory, 'task.md'), 'Write a sum function.')
    const filesystem = await openWorkspace('read-write')

    const content = await filesystem.readFile('/task/task.md', { encoding: 'utf8' })

    expect(content).toBe('Write a sum function.')
  })

  it('writes under /session into the folder of the session', async () => {
    const filesystem = await openWorkspace('read-only')

    await filesystem.writeFile('/session/review.md', 'Approve.')

    const content = await readFile(join(directories.sessionDirectory, 'review.md'), 'utf8')
    expect(content).toBe('Approve.')
  })

  it('shows a file written under /session to /task', async () => {
    const filesystem = await openWorkspace('read-write')

    await filesystem.writeFile('/session/handover.md', 'Next: tests.')

    const content = await filesystem.readFile(
      '/task/sessions/001-logic-developer-agent/handover.md',
      { encoding: 'utf8' }
    )
    expect(content).toBe('Next: tests.')
  })

  it('refuses to write under /task', async () => {
    const filesystem = await openWorkspace('read-write')

    await expect(filesystem.writeFile('/task/task.md', 'Changed.')).rejects.toMatchObject({
      code: 'EACCES'
    })
  })

  it('writes under /work into the work folder with read-write access', async () => {
    const filesystem = await openWorkspace('read-write')

    await filesystem.writeFile('/work/sum.ts', 'export const sum = 1')

    const content = await readFile(join(directories.workDirectory, 'sum.ts'), 'utf8')
    expect(content).toBe('export const sum = 1')
  })

  it('refuses to write under /work with read-only access', async () => {
    const filesystem = await openWorkspace('read-only')

    await expect(filesystem.writeFile('/work/sum.ts', 'Changed.')).rejects.toMatchObject({
      code: 'EACCES'
    })
  })

  it('fails with SESSION_DIRECTORIES_MISSING when the request names no session', async () => {
    await expect(
      resolveSessionWorkspace('read-write')({ requestContext: new RequestContext() })
    ).rejects.toMatchObject({ code: 'SESSION_DIRECTORIES_MISSING' })
  })

  it('lets an agent write a file it read in an earlier step of the session', async () => {
    await writeFile(join(directories.sessionDirectory, 'notes.md'), 'Draft.')
    const agent = new Agent({
      id: 'session-agent',
      name: 'Session agent',
      instructions: 'Work in the session.',
      model: createScriptedModel([
        { toolName: 'mastra_workspace_read_file', toolInput: { path: '/session/notes.md' } },
        {
          toolName: 'mastra_workspace_write_file',
          toolInput: { path: '/session/notes.md', content: 'Final.' }
        },
        'Done.'
      ]),
      workspace: resolveSessionWorkspace('read-write'),
      defaultOptions: { maxSteps: 3 }
    })

    await agent.generate('Rewrite the notes.', {
      requestContext: createSessionRequestContext(directories)
    })

    const content = await readFile(join(directories.sessionDirectory, 'notes.md'), 'utf8')
    expect(content).toBe('Final.')
  })
})
