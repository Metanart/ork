import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { resolveLocalDirectories } from './resolve-local-directories.js'
import type { TGitEntry } from './resolve-local-directories.types.js'

const PACKAGE_NAME = '@metanart/agent-pipeline'
const PROJECTS_DIRECTORY = resolve('projects')
const REPOSITORY_ROOT = join(PROJECTS_DIRECTORY, 'ork')
const PACKAGE_ROOT = join(REPOSITORY_ROOT, 'packages', 'agent-pipeline')
const DEFAULT_WORKSPACE = join(PROJECTS_DIRECTORY, 'ork-pipeline', 'workspace')
const DEFAULT_WORKTREES = join(PROJECTS_DIRECTORY, 'ork-pipeline', 'worktrees')

interface IResolveOptions {
  readonly startDirectory?: string
  readonly packageNamesByDirectory?: Readonly<Record<string, string>>
  readonly gitEntriesByDirectory?: Readonly<Record<string, TGitEntry>>
  readonly homeDirectoryOverride?: string
}

function resolveDirectories({
  startDirectory = PACKAGE_ROOT,
  packageNamesByDirectory = { [PACKAGE_ROOT]: PACKAGE_NAME },
  gitEntriesByDirectory = { [REPOSITORY_ROOT]: { kind: 'directory' } },
  homeDirectoryOverride
}: IResolveOptions = {}) {
  return resolveLocalDirectories({
    startDirectory,
    packageName: PACKAGE_NAME,
    readPackageName: (directory) => packageNamesByDirectory[directory],
    readGitEntry: (directory) => gitEntriesByDirectory[directory],
    ...(homeDirectoryOverride === undefined ? {} : { homeDirectoryOverride })
  })
}

describe('resolveLocalDirectories', () => {
  it('keeps the data in the package and the workspace and the worktrees next to the repository', () => {
    expect(resolveDirectories()).toEqual({
      dataDirectory: join(PACKAGE_ROOT, '.data'),
      workspaceDirectory: DEFAULT_WORKSPACE,
      worktreesDirectory: DEFAULT_WORKTREES,
      repositoryDirectory: REPOSITORY_ROOT,
      rulesDirectory: join(REPOSITORY_ROOT, '.claude', 'rules')
    })
  })

  it('finds the package root above the build output of Mastra', () => {
    const outputDirectory = join(PACKAGE_ROOT, '.mastra', 'output')

    const directories = resolveDirectories({
      startDirectory: outputDirectory,
      packageNamesByDirectory: { [outputDirectory]: 'server', [PACKAGE_ROOT]: PACKAGE_NAME }
    })

    expect(directories.dataDirectory).toBe(join(PACKAGE_ROOT, '.data'))
  })

  it('puts the workspace of a git worktree next to its main repository', () => {
    const worktreeRoot = join(REPOSITORY_ROOT, '.claude', 'worktrees', 'issue-107')
    const worktreePackageRoot = join(worktreeRoot, 'packages', 'agent-pipeline')

    const directories = resolveDirectories({
      startDirectory: worktreePackageRoot,
      packageNamesByDirectory: { [worktreePackageRoot]: PACKAGE_NAME },
      gitEntriesByDirectory: {
        [worktreeRoot]: {
          kind: 'file',
          gitDirectory: join(REPOSITORY_ROOT, '.git', 'worktrees', 'issue-107')
        }
      }
    })

    expect(directories.workspaceDirectory).toBe(DEFAULT_WORKSPACE)
  })

  it('names the main repository and puts the worktrees next to it for a git worktree that holds the package', () => {
    const worktreeRoot = join(REPOSITORY_ROOT, '.claude', 'worktrees', 'issue-107')
    const worktreePackageRoot = join(worktreeRoot, 'packages', 'agent-pipeline')

    const directories = resolveDirectories({
      startDirectory: worktreePackageRoot,
      packageNamesByDirectory: { [worktreePackageRoot]: PACKAGE_NAME },
      gitEntriesByDirectory: {
        [worktreeRoot]: {
          kind: 'file',
          gitDirectory: join(REPOSITORY_ROOT, '.git', 'worktrees', 'issue-107')
        }
      }
    })

    expect(directories).toMatchObject({
      repositoryDirectory: REPOSITORY_ROOT,
      worktreesDirectory: DEFAULT_WORKTREES
    })
  })

  it('reads the project rules from the git worktree that holds the package', () => {
    const worktreeRoot = join(REPOSITORY_ROOT, '.claude', 'worktrees', 'issue-107')
    const worktreePackageRoot = join(worktreeRoot, 'packages', 'agent-pipeline')

    const directories = resolveDirectories({
      startDirectory: worktreePackageRoot,
      packageNamesByDirectory: { [worktreePackageRoot]: PACKAGE_NAME },
      gitEntriesByDirectory: {
        [worktreeRoot]: {
          kind: 'file',
          gitDirectory: join(REPOSITORY_ROOT, '.git', 'worktrees', 'issue-107')
        }
      }
    })

    expect(directories.rulesDirectory).toBe(join(worktreeRoot, '.claude', 'rules'))
  })

  it('puts the workspace into the home directory of the override', () => {
    const homeDirectory = join(PROJECTS_DIRECTORY, 'pipeline-home')

    const directories = resolveDirectories({ homeDirectoryOverride: homeDirectory })

    expect(directories.workspaceDirectory).toBe(join(homeDirectory, 'workspace'))
  })

  it('puts the worktrees into the home directory of the override', () => {
    const homeDirectory = join(PROJECTS_DIRECTORY, 'pipeline-home')

    const directories = resolveDirectories({ homeDirectoryOverride: homeDirectory })

    expect(directories.worktreesDirectory).toBe(join(homeDirectory, 'worktrees'))
  })

  it('names the repository that holds the package although the home directory is overridden', () => {
    const directories = resolveDirectories({
      homeDirectoryOverride: join(PROJECTS_DIRECTORY, 'pipeline-home')
    })

    expect(directories.repositoryDirectory).toBe(REPOSITORY_ROOT)
  })

  it('takes the override outside of any repository', () => {
    const homeDirectory = join(PROJECTS_DIRECTORY, 'pipeline-home')

    const directories = resolveDirectories({
      gitEntriesByDirectory: {},
      homeDirectoryOverride: homeDirectory
    })

    expect(directories.workspaceDirectory).toBe(join(homeDirectory, 'workspace'))
  })

  it('names no repository outside of any repository', () => {
    const directories = resolveDirectories({
      gitEntriesByDirectory: {},
      homeDirectoryOverride: join(PROJECTS_DIRECTORY, 'pipeline-home')
    })

    expect(directories).not.toHaveProperty('repositoryDirectory')
  })

  it('names no folder of project rules outside of any repository', () => {
    const directories = resolveDirectories({
      gitEntriesByDirectory: {},
      homeDirectoryOverride: join(PROJECTS_DIRECTORY, 'pipeline-home')
    })

    expect(directories.rulesDirectory).toBeUndefined()
  })

  it('fails with HOME_DIRECTORY_INVALID when the override is a relative path', () => {
    expect(() => resolveDirectories({ homeDirectoryOverride: 'pipeline-home' })).toThrow(
      expect.objectContaining({
        code: 'HOME_DIRECTORY_INVALID',
        details: { homeDirectory: 'pipeline-home' }
      })
    )
  })

  it.each([REPOSITORY_ROOT, join(PACKAGE_ROOT, 'pipeline')])(
    'fails with HOME_DIRECTORY_INSIDE_REPOSITORY when the override is %s',
    (homeDirectory) => {
      expect(() => resolveDirectories({ homeDirectoryOverride: homeDirectory })).toThrow(
        expect.objectContaining({
          code: 'HOME_DIRECTORY_INSIDE_REPOSITORY',
          details: { homeDirectory, repositoryRoot: REPOSITORY_ROOT }
        })
      )
    }
  )

  it('fails with REPOSITORY_ROOT_NOT_FOUND when no repository holds the package and nothing overrides the home directory', () => {
    expect(() => resolveDirectories({ gitEntriesByDirectory: {} })).toThrow(
      expect.objectContaining({
        code: 'REPOSITORY_ROOT_NOT_FOUND',
        details: { packageRoot: PACKAGE_ROOT }
      })
    )
  })

  it('fails with PACKAGE_ROOT_NOT_FOUND when no directory above belongs to the package', () => {
    expect(() => resolveDirectories({ packageNamesByDirectory: {} })).toThrow(
      expect.objectContaining({
        code: 'PACKAGE_ROOT_NOT_FOUND',
        details: { startDirectory: PACKAGE_ROOT }
      })
    )
  })
})
