import { lstat, realpath } from 'node:fs/promises'
import { relative } from 'node:path'

import { readGitOutput, runGit } from './run-git.js'
import type { TOpenWorktreeOptions, TWorktree } from './worktree.types.js'
import { WorktreeError } from './worktree-error.js'

const MISSING_PATH_ERROR_CODE = 'ENOENT'
const READ_COMMON_DIRECTORY = ['rev-parse', '--path-format=absolute', '--git-common-dir']
const READ_TOP_DIRECTORY = ['rev-parse', '--show-toplevel']
const READ_CURRENT_BRANCH = ['branch', '--show-current']

type TWorktreePlace = Pick<TOpenWorktreeOptions, 'worktreeDirectory' | 'branch'> & {
  readonly commonDirectory: string
}

async function isThere(path: string): Promise<boolean> {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === MISSING_PATH_ERROR_CODE) {
      return false
    }
    throw error
  }
}

async function isSamePath(firstPath: string, secondPath: string): Promise<boolean> {
  const [firstRealPath, secondRealPath] = await Promise.all([
    realpath(firstPath),
    realpath(secondPath)
  ])
  return relative(firstRealPath, secondRealPath) === ''
}

async function resolveBaseCommit(repositoryDirectory: string, baseRef: string): Promise<string> {
  const { exitCode, output } = await runGit(repositoryDirectory, [
    'rev-parse',
    '--verify',
    '--quiet',
    `${baseRef}^{commit}`
  ])
  if (exitCode !== 0) {
    throw new WorktreeError(
      'BASE_REF_NOT_FOUND',
      `The repository ${repositoryDirectory} has no commit for the base ref "${baseRef}"`,
      { repositoryDirectory, baseRef }
    )
  }
  return output.trim()
}

async function isWorktreeOnBranch({
  commonDirectory,
  worktreeDirectory,
  branch
}: TWorktreePlace): Promise<boolean> {
  const [topDirectory, worktreeCommonDirectory, currentBranch] = await Promise.all([
    runGit(worktreeDirectory, READ_TOP_DIRECTORY),
    runGit(worktreeDirectory, READ_COMMON_DIRECTORY),
    runGit(worktreeDirectory, READ_CURRENT_BRANCH)
  ])
  const isCheckout = [topDirectory, worktreeCommonDirectory, currentBranch].every(
    ({ exitCode }) => exitCode === 0
  )
  return (
    isCheckout &&
    currentBranch.output.trim() === branch &&
    (await isSamePath(topDirectory.output.trim(), worktreeDirectory)) &&
    (await isSamePath(worktreeCommonDirectory.output.trim(), commonDirectory))
  )
}

async function hasBranch(repositoryDirectory: string, branch: string): Promise<boolean> {
  const { exitCode } = await runGit(repositoryDirectory, [
    'show-ref',
    '--verify',
    '--quiet',
    `refs/heads/${branch}`
  ])
  return exitCode === 0
}

export async function openWorktree({
  repositoryDirectory,
  worktreeDirectory,
  branch,
  baseRef
}: TOpenWorktreeOptions): Promise<TWorktree> {
  const commonDirectory = await readGitOutput(repositoryDirectory, READ_COMMON_DIRECTORY)
  const baseCommit = await resolveBaseCommit(repositoryDirectory, baseRef)
  if (await isThere(worktreeDirectory)) {
    if (!(await isWorktreeOnBranch({ commonDirectory, worktreeDirectory, branch }))) {
      throw new WorktreeError(
        'WORKTREE_DIRECTORY_CONFLICT',
        `The folder ${worktreeDirectory} exists and is not a worktree of ${repositoryDirectory} on the branch ${branch}`,
        { repositoryDirectory, worktreeDirectory, branch }
      )
    }
    return { worktreeDirectory, branch, isCreated: false }
  }
  if (await hasBranch(repositoryDirectory, branch)) {
    throw new WorktreeError(
      'WORKTREE_BRANCH_EXISTS',
      `The branch ${branch} of ${repositoryDirectory} exists without its worktree ${worktreeDirectory}`,
      { repositoryDirectory, worktreeDirectory, branch }
    )
  }
  await readGitOutput(repositoryDirectory, [
    'worktree',
    'add',
    '-b',
    branch,
    worktreeDirectory,
    baseCommit
  ])
  return { worktreeDirectory, branch, baseCommit, isCreated: true }
}
