import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'

import { LocalDirectoriesError } from './local-directories-error.js'
import type {
  TGitEntryReader,
  TLocalDirectories,
  TPackageNameReader,
  TResolveLocalDirectoriesOptions
} from './resolve-local-directories.types.js'

const HOME_DIRECTORY_VARIABLE = 'AGENT_PIPELINE_HOME'
const WORKSPACE_DIRECTORY_NAME = 'workspace'

function findDirectoryUp(
  startDirectory: string,
  isWanted: (directory: string) => boolean
): string | undefined {
  let directory = startDirectory
  while (!isWanted(directory)) {
    const parentDirectory = dirname(directory)
    if (parentDirectory === directory) {
      return undefined
    }
    directory = parentDirectory
  }
  return directory
}

function findPackageRoot(
  startDirectory: string,
  packageName: string,
  readPackageName: TPackageNameReader
): string {
  const packageRoot = findDirectoryUp(
    startDirectory,
    (directory) => readPackageName(directory) === packageName
  )
  if (packageRoot === undefined) {
    throw new LocalDirectoriesError(
      'PACKAGE_ROOT_NOT_FOUND',
      `No directory from ${startDirectory} up holds the package ${packageName}`,
      { startDirectory }
    )
  }
  return packageRoot
}

function findMainRepositoryRoot(
  packageRoot: string,
  readGitEntry: TGitEntryReader
): string | undefined {
  const repositoryRoot = findDirectoryUp(
    packageRoot,
    (directory) => readGitEntry(directory) !== undefined
  )
  if (repositoryRoot === undefined) {
    return undefined
  }
  const gitEntry = readGitEntry(repositoryRoot)
  if (gitEntry?.kind !== 'file') {
    return repositoryRoot
  }
  const gitDirectory = resolve(repositoryRoot, gitEntry.gitDirectory)
  const isWorktree = basename(dirname(gitDirectory)) === 'worktrees'
  return isWorktree ? dirname(dirname(dirname(gitDirectory))) : repositoryRoot
}

function isInside(directory: string, parentDirectory: string): boolean {
  const relativePath = relative(parentDirectory, directory)
  return relativePath === '' || (!relativePath.startsWith('..') && !isAbsolute(relativePath))
}

function checkHomeOverride(homeDirectory: string, repositoryRoot: string | undefined): string {
  if (!isAbsolute(homeDirectory)) {
    throw new LocalDirectoriesError(
      'HOME_DIRECTORY_INVALID',
      `${HOME_DIRECTORY_VARIABLE} must be an absolute path`,
      { homeDirectory }
    )
  }
  if (repositoryRoot !== undefined && isInside(homeDirectory, repositoryRoot)) {
    throw new LocalDirectoriesError(
      'HOME_DIRECTORY_INSIDE_REPOSITORY',
      `${HOME_DIRECTORY_VARIABLE} must lie outside the repository, or the tools of the repository see the files of the agents`,
      { homeDirectory, repositoryRoot }
    )
  }
  return homeDirectory
}

function resolveDefaultHome(packageRoot: string, repositoryRoot: string | undefined): string {
  if (repositoryRoot === undefined) {
    throw new LocalDirectoriesError(
      'REPOSITORY_ROOT_NOT_FOUND',
      `No git repository holds ${packageRoot}: set ${HOME_DIRECTORY_VARIABLE}`,
      { packageRoot }
    )
  }
  return join(dirname(repositoryRoot), `${basename(repositoryRoot)}-pipeline`)
}

export function resolveLocalDirectories({
  startDirectory,
  packageName,
  readPackageName,
  readGitEntry,
  homeDirectoryOverride
}: TResolveLocalDirectoriesOptions): TLocalDirectories {
  const packageRoot = findPackageRoot(startDirectory, packageName, readPackageName)
  const repositoryRoot = findMainRepositoryRoot(packageRoot, readGitEntry)
  const homeDirectory =
    homeDirectoryOverride === undefined
      ? resolveDefaultHome(packageRoot, repositoryRoot)
      : checkHomeOverride(homeDirectoryOverride, repositoryRoot)
  return {
    dataDirectory: join(packageRoot, '.data'),
    workspaceDirectory: join(homeDirectory, WORKSPACE_DIRECTORY_NAME)
  }
}
