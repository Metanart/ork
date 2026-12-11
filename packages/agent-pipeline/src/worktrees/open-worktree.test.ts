import { access, mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  commitGitFile,
  createGitRepository,
  GIT_REPOSITORY_BRANCH,
  GIT_REPOSITORY_NOTES_TEXT,
  useTemporaryDirectories
} from '@/test-fixtures'

import { openWorktree } from './open-worktree.js'
import { readGitOutput } from './run-git.js'
import type { TOpenWorktreeOptions } from './worktree.types.js'

const BRANCH = 'pipeline/parse-duration'
const BASE_TAG = 'base'
const DRAFT_TEXT = 'A draft of the developer.'
const READ_HEAD_COMMIT = ['rev-parse', 'HEAD']
const READ_CURRENT_BRANCH = ['branch', '--show-current']

const createTemporaryDirectory = useTemporaryDirectories()

type TRepository = {
  readonly options: TOpenWorktreeOptions
  readonly temporaryDirectory: string
  readonly baseCommit: string
}

async function createRepository(): Promise<TRepository> {
  const temporaryDirectory = await createTemporaryDirectory()
  const repositoryDirectory = join(temporaryDirectory, 'repository')
  await createGitRepository(repositoryDirectory)
  const baseCommit = await readGitOutput(repositoryDirectory, READ_HEAD_COMMIT)
  await readGitOutput(repositoryDirectory, ['tag', '--annotate', BASE_TAG, '--message', 'The base'])
  await commitGitFile(repositoryDirectory, 'later.txt', 'Add a later file')
  return {
    options: {
      repositoryDirectory,
      worktreeDirectory: join(temporaryDirectory, 'worktrees', 'parse-duration'),
      branch: BRANCH,
      baseRef: BASE_TAG
    },
    temporaryDirectory,
    baseCommit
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

describe('openWorktree', () => {
  it('creates the folder of the worktree with the files of the base ref', async () => {
    const { options } = await createRepository()

    await openWorktree(options)

    expect(await readFile(join(options.worktreeDirectory, 'notes.txt'), 'utf8')).toBe(
      GIT_REPOSITORY_NOTES_TEXT
    )
  })

  it('starts the worktree at the commit of the base ref and not at the head of the repository', async () => {
    const { options, baseCommit } = await createRepository()

    await openWorktree(options)

    expect({
      headCommit: await readGitOutput(options.worktreeDirectory, READ_HEAD_COMMIT),
      hasLaterFile: await isThere(join(options.worktreeDirectory, 'later.txt'))
    }).toEqual({ headCommit: baseCommit, hasLaterFile: false })
  })

  it('puts the worktree on the new branch', async () => {
    const { options } = await createRepository()

    await openWorktree(options)

    expect(await readGitOutput(options.worktreeDirectory, READ_CURRENT_BRANCH)).toBe(BRANCH)
  })

  it('returns the created worktree with the commit of its base ref', async () => {
    const { options, baseCommit } = await createRepository()

    const worktree = await openWorktree(options)

    expect(worktree).toEqual({
      worktreeDirectory: options.worktreeDirectory,
      branch: BRANCH,
      baseCommit,
      isCreated: true
    })
  })

  it('leaves the checkout of the repository on its branch and without changes', async () => {
    const { options } = await createRepository()

    await openWorktree(options)

    expect({
      branch: await readGitOutput(options.repositoryDirectory, READ_CURRENT_BRANCH),
      changedFiles: await readGitOutput(options.repositoryDirectory, ['status', '--porcelain'])
    }).toEqual({ branch: GIT_REPOSITORY_BRANCH, changedFiles: '' })
  })
})

describe('openWorktree for a worktree that exists', () => {
  it('returns the worktree as not created and without a base commit', async () => {
    const { options } = await createRepository()
    await openWorktree(options)

    const worktree = await openWorktree(options)

    expect(worktree).toEqual({
      worktreeDirectory: options.worktreeDirectory,
      branch: BRANCH,
      isCreated: false
    })
  })

  it('keeps the files that are not committed', async () => {
    const { options } = await createRepository()
    await openWorktree(options)
    await writeFile(join(options.worktreeDirectory, 'draft.txt'), DRAFT_TEXT)

    await openWorktree(options)

    expect(await readFile(join(options.worktreeDirectory, 'draft.txt'), 'utf8')).toBe(DRAFT_TEXT)
  })

  it('keeps the commits of its branch', async () => {
    const { options } = await createRepository()
    await openWorktree(options)
    await commitGitFile(options.worktreeDirectory, 'draft.txt', 'Add a draft')
    const draftCommit = await readGitOutput(options.worktreeDirectory, READ_HEAD_COMMIT)

    await openWorktree(options)

    expect(await readGitOutput(options.worktreeDirectory, READ_HEAD_COMMIT)).toBe(draftCommit)
  })

  it('takes the worktree through a link to its folder', async () => {
    const { options, temporaryDirectory } = await createRepository()
    await openWorktree(options)
    const linkedDirectory = join(temporaryDirectory, 'linked-worktree')
    await symlink(options.worktreeDirectory, linkedDirectory, 'junction')

    const worktree = await openWorktree({ ...options, worktreeDirectory: linkedDirectory })

    expect(worktree).toMatchObject({ worktreeDirectory: linkedDirectory, isCreated: false })
  })
})

describe('openWorktree with a base ref that is not a commit of the repository', () => {
  it.each(['no-such-ref', '--all', '', 'base:notes.txt', 'base^{tree}'])(
    'fails with BASE_REF_NOT_FOUND for the base ref "%s"',
    async (baseRef) => {
      const { options } = await createRepository()

      await expect(openWorktree({ ...options, baseRef })).rejects.toMatchObject({
        code: 'BASE_REF_NOT_FOUND',
        details: { repositoryDirectory: options.repositoryDirectory, baseRef }
      })
    }
  )

  it('creates neither the folder nor the branch', async () => {
    const { options } = await createRepository()

    await openWorktree({ ...options, baseRef: 'no-such-ref' }).catch(() => undefined)

    expect({
      hasWorktreeDirectory: await isThere(options.worktreeDirectory),
      branches: await listBranches(options.repositoryDirectory)
    }).toEqual({ hasWorktreeDirectory: false, branches: GIT_REPOSITORY_BRANCH })
  })

  it('fails although the worktree exists', async () => {
    const { options } = await createRepository()
    await openWorktree(options)

    await expect(openWorktree({ ...options, baseRef: 'no-such-ref' })).rejects.toMatchObject({
      code: 'BASE_REF_NOT_FOUND'
    })
  })

  it('fails with GIT_COMMAND_FAILED for a folder of the repository that is not a git repository', async () => {
    const { options, temporaryDirectory } = await createRepository()
    const plainDirectory = join(temporaryDirectory, 'plain')
    await mkdir(plainDirectory)

    await expect(
      openWorktree({ ...options, repositoryDirectory: plainDirectory })
    ).rejects.toMatchObject({
      code: 'GIT_COMMAND_FAILED',
      details: { directory: plainDirectory }
    })
  })
})

describe('openWorktree with a folder that is taken', () => {
  const CONFLICT = { code: 'WORKTREE_DIRECTORY_CONFLICT' }

  it('fails with WORKTREE_DIRECTORY_CONFLICT, the folder and the branch for a folder that is not a worktree', async () => {
    const { options } = await createRepository()
    await mkdir(options.worktreeDirectory, { recursive: true })

    await expect(openWorktree(options)).rejects.toMatchObject({
      ...CONFLICT,
      details: {
        repositoryDirectory: options.repositoryDirectory,
        worktreeDirectory: options.worktreeDirectory,
        branch: BRANCH
      }
    })
  })

  it('fails for a file in the place of the folder', async () => {
    const { options } = await createRepository()
    await mkdir(join(options.worktreeDirectory, '..'), { recursive: true })
    await writeFile(options.worktreeDirectory, 'A file in the place of the folder.')

    await expect(openWorktree(options)).rejects.toMatchObject(CONFLICT)
  })

  it('fails for a worktree of the repository on another branch', async () => {
    const { options } = await createRepository()
    await openWorktree({ ...options, branch: 'pipeline/another-task' })

    await expect(openWorktree(options)).rejects.toMatchObject(CONFLICT)
  })

  it('fails for a worktree whose head is not on a branch', async () => {
    const { options } = await createRepository()
    await openWorktree(options)
    await readGitOutput(options.worktreeDirectory, ['checkout', '--detach'])

    await expect(openWorktree(options)).rejects.toMatchObject(CONFLICT)
  })

  it('fails for a checkout of another repository on a branch of the same name', async () => {
    const { options } = await createRepository()
    await createGitRepository(options.worktreeDirectory)
    await readGitOutput(options.worktreeDirectory, ['checkout', '-b', BRANCH])

    await expect(openWorktree(options)).rejects.toMatchObject(CONFLICT)
  })

  it('fails for a repository without a checkout whose head names the branch', async () => {
    const { options } = await createRepository()
    await mkdir(options.worktreeDirectory, { recursive: true })
    await readGitOutput(options.worktreeDirectory, ['init', '--bare', '--initial-branch', BRANCH])

    await expect(openWorktree(options)).rejects.toMatchObject(CONFLICT)
  })

  it('fails for a folder inside the worktree of the branch', async () => {
    const { options } = await createRepository()
    await openWorktree(options)
    const innerDirectory = join(options.worktreeDirectory, 'inner')
    await mkdir(innerDirectory)

    await expect(
      openWorktree({ ...options, worktreeDirectory: innerDirectory })
    ).rejects.toMatchObject(CONFLICT)
  })

  it('leaves the folder as it was', async () => {
    const { options } = await createRepository()
    await mkdir(options.worktreeDirectory, { recursive: true })
    await writeFile(join(options.worktreeDirectory, 'draft.txt'), DRAFT_TEXT)

    await openWorktree(options).catch(() => undefined)

    expect({
      draft: await readFile(join(options.worktreeDirectory, 'draft.txt'), 'utf8'),
      isCheckout: await isThere(join(options.worktreeDirectory, '.git'))
    }).toEqual({ draft: DRAFT_TEXT, isCheckout: false })
  })
})

describe('openWorktree with a branch that exists without its folder', () => {
  it('fails with WORKTREE_BRANCH_EXISTS and the branch', async () => {
    const { options } = await createRepository()
    await readGitOutput(options.repositoryDirectory, ['branch', BRANCH, BASE_TAG])

    await expect(openWorktree(options)).rejects.toMatchObject({
      code: 'WORKTREE_BRANCH_EXISTS',
      details: { repositoryDirectory: options.repositoryDirectory, branch: BRANCH }
    })
  })

  it('creates no folder', async () => {
    const { options } = await createRepository()
    await readGitOutput(options.repositoryDirectory, ['branch', BRANCH, BASE_TAG])

    await openWorktree(options).catch(() => undefined)

    expect(await isThere(options.worktreeDirectory)).toBe(false)
  })
})
