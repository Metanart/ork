import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { openTaskFolder, readTaskJournal } from '@/tasks'
import {
  commitGitFile,
  createGitRepository,
  GIT_REPOSITORY_BRANCH,
  GIT_REPOSITORY_NOTES_TEXT,
  useTemporaryDirectories
} from '@/test-fixtures'
import { readGitOutput } from '@/worktrees'

import { openPipelineRun } from './open-pipeline-run.js'
import type { TWorktreeSettings } from './pipeline-run.types.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const TASK_BRANCH = 'pipeline/parse-duration'
const RUN_STARTED_AT = '2026-12-12T09:00:00.000Z'

const createTemporaryDirectory = useTemporaryDirectories()

type TRepositoryDirectories = {
  readonly tasksDirectory: string
  readonly worktreeSettings: TWorktreeSettings
  readonly worktreeDirectory: string
}

async function createTasksDirectory(): Promise<string> {
  return join(await createTemporaryDirectory(), 'tasks')
}

async function createRepositoryDirectories(): Promise<TRepositoryDirectories> {
  const temporaryDirectory = await createTemporaryDirectory()
  const repositoryDirectory = join(temporaryDirectory, 'repository')
  const worktreesDirectory = join(temporaryDirectory, 'worktrees')
  await createGitRepository(repositoryDirectory)
  return {
    tasksDirectory: join(temporaryDirectory, 'tasks'),
    worktreeSettings: { repositoryDirectory, worktreesDirectory },
    worktreeDirectory: join(worktreesDirectory, TASK_ID)
  }
}

async function isThere(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

function listBranches(repositoryDirectory: string): Promise<string> {
  return readGitOutput(repositoryDirectory, ['branch', '--format=%(refname:short)'])
}

describe('openPipelineRun', () => {
  it('names the folder of the task', async () => {
    const tasksDirectory = await createTasksDirectory()

    const pipelineRun = await openPipelineRun({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(pipelineRun.taskDirectory).toBe(join(tasksDirectory, TASK_ID))
  })

  it('writes the task into the folder of the task', async () => {
    const tasksDirectory = await createTasksDirectory()

    await openPipelineRun({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(await readFile(join(tasksDirectory, TASK_ID, 'task', 'task.md'), 'utf8')).toBe(TASK_TEXT)
  })

  it('starts with no cycles', async () => {
    const tasksDirectory = await createTasksDirectory()

    const pipelineRun = await openPipelineRun({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(pipelineRun.cycles).toEqual([])
  })

  it('keeps the id of the task and its work folder', async () => {
    const tasksDirectory = await createTasksDirectory()
    const workDirectory = join(tasksDirectory, '..', 'work')

    const pipelineRun = await openPipelineRun({
      tasksDirectory,
      taskId: TASK_ID,
      task: TASK_TEXT,
      workDirectory
    })

    expect(pipelineRun).toMatchObject({ taskId: TASK_ID, workDirectory })
  })

  it('keeps the text of the task only in the file of the task', async () => {
    const tasksDirectory = await createTasksDirectory()

    const pipelineRun = await openPipelineRun({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(pipelineRun).not.toHaveProperty('task')
  })

  it('names the work folder of the task when none was given', async () => {
    const tasksDirectory = await createTasksDirectory()

    const pipelineRun = await openPipelineRun({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(pipelineRun.workDirectory).toBe(join(tasksDirectory, TASK_ID, 'work'))
  })

  it('names no branch for a task without a base ref', async () => {
    const { tasksDirectory, worktreeSettings } = await createRepositoryDirectories()

    const pipelineRun = await openPipelineRun({
      tasksDirectory,
      worktreeSettings,
      taskId: TASK_ID,
      task: TASK_TEXT
    })

    expect(pipelineRun).not.toHaveProperty('branch')
  })

  it('creates no worktree for a task without a base ref', async () => {
    const { tasksDirectory, worktreeSettings } = await createRepositoryDirectories()

    await openPipelineRun({ tasksDirectory, worktreeSettings, taskId: TASK_ID, task: TASK_TEXT })

    expect({
      hasWorktreesDirectory: await isThere(worktreeSettings.worktreesDirectory),
      branches: await listBranches(worktreeSettings.repositoryDirectory)
    }).toEqual({ hasWorktreesDirectory: false, branches: GIT_REPOSITORY_BRANCH })
  })

  it('refuses a task id that is not a slug', async () => {
    const tasksDirectory = await createTasksDirectory()

    await expect(
      openPipelineRun({ tasksDirectory, taskId: 'Not a slug', task: TASK_TEXT })
    ).rejects.toMatchObject({ code: 'INVALID_TASK_ID' })
  })
})

describe('openPipelineRun at a set time', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(RUN_STARTED_AT)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('records the time at which the run started', async () => {
    const tasksDirectory = await createTasksDirectory()

    const pipelineRun = await openPipelineRun({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })

    expect(pipelineRun.startedAt).toBe(RUN_STARTED_AT)
  })
})

describe('openPipelineRun with a base ref', () => {
  it('names the worktree of the task as its work folder and the branch of the task', async () => {
    const { tasksDirectory, worktreeSettings, worktreeDirectory } =
      await createRepositoryDirectories()

    const pipelineRun = await openPipelineRun({
      tasksDirectory,
      worktreeSettings,
      taskId: TASK_ID,
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(pipelineRun).toMatchObject({ workDirectory: worktreeDirectory, branch: TASK_BRANCH })
  })

  it('creates the worktree of the task on its branch with the files of the base ref', async () => {
    const { tasksDirectory, worktreeSettings, worktreeDirectory } =
      await createRepositoryDirectories()

    await openPipelineRun({
      tasksDirectory,
      worktreeSettings,
      taskId: TASK_ID,
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect({
      notes: await readFile(join(worktreeDirectory, 'notes.txt'), 'utf8'),
      branch: await readGitOutput(worktreeDirectory, ['branch', '--show-current'])
    }).toEqual({ notes: GIT_REPOSITORY_NOTES_TEXT, branch: TASK_BRANCH })
  })

  it('records the worktree with its base ref in the journal of the task', async () => {
    const { tasksDirectory, worktreeSettings, worktreeDirectory } =
      await createRepositoryDirectories()
    const baseCommit = await readGitOutput(worktreeSettings.repositoryDirectory, [
      'rev-parse',
      GIT_REPOSITORY_BRANCH
    ])

    await openPipelineRun({
      tasksDirectory,
      worktreeSettings,
      taskId: TASK_ID,
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH
    })

    const journal = await readTaskJournal(
      await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    )
    expect(journal).toEqual([
      {
        type: 'worktree-opened',
        openedAt: expect.any(String),
        worktreeDirectory,
        branch: TASK_BRANCH,
        baseRef: GIT_REPOSITORY_BRANCH,
        baseCommit,
        isCreated: true
      }
    ])
  })

  it('opens the worktree of a task that already has one', async () => {
    const { tasksDirectory, worktreeSettings, worktreeDirectory } =
      await createRepositoryDirectories()
    const task = {
      tasksDirectory,
      worktreeSettings,
      taskId: TASK_ID,
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH
    }
    await openPipelineRun(task)

    const pipelineRun = await openPipelineRun(task)

    expect(pipelineRun).toMatchObject({ workDirectory: worktreeDirectory, branch: TASK_BRANCH })
  })

  it('records the worktree opened again as not created and without a base after its base ref moved on', async () => {
    const { tasksDirectory, worktreeSettings, worktreeDirectory } =
      await createRepositoryDirectories()
    const task = {
      tasksDirectory,
      worktreeSettings,
      taskId: TASK_ID,
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH
    }
    const baseCommit = await readGitOutput(worktreeSettings.repositoryDirectory, [
      'rev-parse',
      GIT_REPOSITORY_BRANCH
    ])
    await openPipelineRun(task)
    await commitGitFile(worktreeSettings.repositoryDirectory, 'later.txt', 'Add a later file')

    await openPipelineRun(task)

    const journal = await readTaskJournal(
      await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    )
    const openedRecord = {
      type: 'worktree-opened',
      openedAt: expect.any(String),
      worktreeDirectory,
      branch: TASK_BRANCH
    }
    expect(journal).toEqual([
      { ...openedRecord, baseRef: GIT_REPOSITORY_BRANCH, baseCommit, isCreated: true },
      { ...openedRecord, isCreated: false }
    ])
  })

  it('fails with BASE_REF_NOT_FOUND for a base ref that the repository does not have', async () => {
    const { tasksDirectory, worktreeSettings } = await createRepositoryDirectories()

    await expect(
      openPipelineRun({
        tasksDirectory,
        worktreeSettings,
        taskId: TASK_ID,
        task: TASK_TEXT,
        baseRef: 'no-such-ref'
      })
    ).rejects.toMatchObject({ code: 'BASE_REF_NOT_FOUND', details: { baseRef: 'no-such-ref' } })
  })

  it('creates no worktree for a task id that is not a slug', async () => {
    const { tasksDirectory, worktreeSettings } = await createRepositoryDirectories()

    await openPipelineRun({
      tasksDirectory,
      worktreeSettings,
      taskId: 'Not a slug',
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH
    }).catch(() => undefined)

    expect({
      hasWorktreesDirectory: await isThere(worktreeSettings.worktreesDirectory),
      branches: await listBranches(worktreeSettings.repositoryDirectory)
    }).toEqual({ hasWorktreesDirectory: false, branches: GIT_REPOSITORY_BRANCH })
  })
})

describe('openPipelineRun with a base ref that it cannot use', () => {
  it('fails with PIPELINE_WORK_FOLDER_CONFLICT for a base ref together with a work folder', async () => {
    const { tasksDirectory, worktreeSettings } = await createRepositoryDirectories()

    await expect(
      openPipelineRun({
        tasksDirectory,
        worktreeSettings,
        taskId: TASK_ID,
        task: TASK_TEXT,
        baseRef: GIT_REPOSITORY_BRANCH,
        workDirectory: join(tasksDirectory, '..', 'work')
      })
    ).rejects.toMatchObject({ code: 'PIPELINE_WORK_FOLDER_CONFLICT', details: { taskId: TASK_ID } })
  })

  it('opens neither the folder of the task nor a worktree for a base ref together with a work folder', async () => {
    const { tasksDirectory, worktreeSettings } = await createRepositoryDirectories()

    await openPipelineRun({
      tasksDirectory,
      worktreeSettings,
      taskId: TASK_ID,
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH,
      workDirectory: join(tasksDirectory, '..', 'work')
    }).catch(() => undefined)

    expect({
      hasTasksDirectory: await isThere(tasksDirectory),
      hasWorktreesDirectory: await isThere(worktreeSettings.worktreesDirectory)
    }).toEqual({ hasTasksDirectory: false, hasWorktreesDirectory: false })
  })

  it('fails with PIPELINE_REPOSITORY_MISSING for a base ref when it was given no repository', async () => {
    const tasksDirectory = await createTasksDirectory()

    await expect(
      openPipelineRun({
        tasksDirectory,
        taskId: TASK_ID,
        task: TASK_TEXT,
        baseRef: GIT_REPOSITORY_BRANCH
      })
    ).rejects.toMatchObject({ code: 'PIPELINE_REPOSITORY_MISSING', details: { taskId: TASK_ID } })
  })

  it('opens no folder of the task for a base ref when it was given no repository', async () => {
    const tasksDirectory = await createTasksDirectory()

    await openPipelineRun({
      tasksDirectory,
      taskId: TASK_ID,
      task: TASK_TEXT,
      baseRef: GIT_REPOSITORY_BRANCH
    }).catch(() => undefined)

    expect(await isThere(tasksDirectory)).toBe(false)
  })
})
