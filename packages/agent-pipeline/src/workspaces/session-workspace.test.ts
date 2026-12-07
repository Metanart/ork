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
let sessionsDirectory: string
let reportDirectory: string

beforeEach(async () => {
  rootDirectory = await mkdtemp(join(tmpdir(), 'session-workspace-'))
  sessionsDirectory = join(rootDirectory, 'sessions')
  reportDirectory = join(sessionsDirectory, '001-logic-developer-agent')
  directories = {
    taskFileDirectory: join(rootDirectory, 'task'),
    sessionDirectory: join(sessionsDirectory, '002-logic-reviewer-agent'),
    workDirectory: join(rootDirectory, 'work')
  }
  await mkdir(directories.taskFileDirectory, { recursive: true })
  await mkdir(directories.sessionDirectory, { recursive: true })
  await mkdir(reportDirectory, { recursive: true })
  await mkdir(directories.workDirectory, { recursive: true })
})

afterEach(async () => {
  await rm(rootDirectory, { recursive: true, force: true })
})

async function openWorkspace(
  workAccess: 'read-write' | 'read-only',
  sessionDirectories: TSessionDirectories = directories
) {
  const workspace = await resolveSessionWorkspace(workAccess)({
    requestContext: createSessionRequestContext(sessionDirectories)
  })
  const { filesystem } = workspace
  if (!filesystem) {
    throw new Error('The session workspace has no filesystem')
  }
  return filesystem
}

describe('resolveSessionWorkspace', () => {
  it('reads the task under /task', async () => {
    await writeFile(join(directories.taskFileDirectory, 'task.md'), 'Write a sum function.')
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

  it('shows a file written under /session to /sessions when the request names the sessions folder', async () => {
    const filesystem = await openWorkspace('read-write', { ...directories, sessionsDirectory })

    await filesystem.writeFile('/session/handover.md', 'Next: tests.')

    const content = await filesystem.readFile('/sessions/002-logic-reviewer-agent/handover.md', {
      encoding: 'utf8'
    })
    expect(content).toBe('Next: tests.')
  })

  it('shows no /sessions when the request names no sessions folder', async () => {
    const filesystem = await openWorkspace('read-write')

    await expect(filesystem.exists('/sessions')).resolves.toBe(false)
  })

  it('refuses to write under /sessions', async () => {
    const filesystem = await openWorkspace('read-write', { ...directories, sessionsDirectory })

    await expect(
      filesystem.writeFile('/sessions/001-logic-developer-agent/report.md', 'Changed.')
    ).rejects.toMatchObject({ code: 'EACCES' })
  })

  it('reads the files of the reviewed session under /report when the request names it', async () => {
    await writeFile(join(reportDirectory, 'report.md'), 'Added sum.')
    const filesystem = await openWorkspace('read-only', { ...directories, reportDirectory })

    const content = await filesystem.readFile('/report/report.md', { encoding: 'utf8' })

    expect(content).toBe('Added sum.')
  })

  it('refuses to write under /report', async () => {
    const filesystem = await openWorkspace('read-only', { ...directories, reportDirectory })

    await expect(filesystem.writeFile('/report/report.md', 'Changed.')).rejects.toMatchObject({
      code: 'EACCES'
    })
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
