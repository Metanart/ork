import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  createGitRepository,
  GIT_REPOSITORY_COMMIT_SUBJECT,
  useTemporaryDirectories
} from '@/test-fixtures'

import { readGitOutput, runGit } from './run-git.js'

const READ_COMMIT_SUBJECTS = ['log', '--format=%s']
const READ_HEAD_COMMIT = ['rev-parse', 'HEAD']
const NOT_A_REPOSITORY_EXIT_CODE = 128

const createTemporaryDirectory = useTemporaryDirectories()

afterEach(() => {
  vi.unstubAllEnvs()
})

async function createRepository(): Promise<string> {
  const repositoryDirectory = join(await createTemporaryDirectory(), 'repository')
  await createGitRepository(repositoryDirectory)
  return repositoryDirectory
}

async function createPlainDirectory(): Promise<string> {
  const plainDirectory = join(await createTemporaryDirectory(), 'plain')
  await mkdir(plainDirectory)
  return plainDirectory
}

describe('readGitOutput', () => {
  it('returns what git printed in the given folder without the line break at its end', async () => {
    const repositoryDirectory = await createRepository()

    const output = await readGitOutput(repositoryDirectory, READ_COMMIT_SUBJECTS)

    expect(output).toBe(GIT_REPOSITORY_COMMIT_SUBJECT)
  })

  it('fails with GIT_COMMAND_FAILED, the command and its exit code when git ends with an error', async () => {
    const plainDirectory = await createPlainDirectory()

    await expect(readGitOutput(plainDirectory, READ_HEAD_COMMIT)).rejects.toMatchObject({
      code: 'GIT_COMMAND_FAILED',
      details: {
        directory: plainDirectory,
        command: 'rev-parse HEAD',
        exitCode: NOT_A_REPOSITORY_EXIT_CODE,
        errorOutput: expect.stringMatching(/\S/)
      }
    })
  })

  it('fails with GIT_COMMAND_FAILED and the error of the system when git cannot be started', async () => {
    const plainDirectory = await createPlainDirectory()
    vi.stubEnv('PATH', '')

    await expect(readGitOutput(plainDirectory, ['--version'])).rejects.toMatchObject({
      code: 'GIT_COMMAND_FAILED',
      details: { directory: plainDirectory, command: '--version', systemErrorCode: 'ENOENT' }
    })
  })

  it.each(['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY'])(
    'reads the repository of the given folder although %s of the environment names another place',
    async (variableName) => {
      const repositoryDirectory = await createRepository()
      vi.stubEnv(variableName, join(repositoryDirectory, '..', 'another-place'))

      const changedFiles = await readGitOutput(repositoryDirectory, ['status', '--porcelain'])
      const commitSubjects = await readGitOutput(repositoryDirectory, READ_COMMIT_SUBJECTS)

      expect({ changedFiles, commitSubjects }).toEqual({
        changedFiles: '',
        commitSubjects: GIT_REPOSITORY_COMMIT_SUBJECT
      })
    }
  )
})

describe('runGit', () => {
  it('returns the exit code 0 and the output of a git command that ended well', async () => {
    const repositoryDirectory = await createRepository()

    const result = await runGit(repositoryDirectory, READ_COMMIT_SUBJECTS)

    expect(result).toEqual({
      exitCode: 0,
      output: GIT_REPOSITORY_COMMIT_SUBJECT + '\n',
      errorOutput: ''
    })
  })

  it('returns the exit code of a git command that ended with an error', async () => {
    const plainDirectory = await createPlainDirectory()

    const result = await runGit(plainDirectory, READ_HEAD_COMMIT)

    expect(result).toMatchObject({ exitCode: NOT_A_REPOSITORY_EXIT_CODE, output: '' })
  })
})
