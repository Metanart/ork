import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { resolveLocalDirectories } from './resolve-local-directories.js'

const PACKAGE_NAME = '@metanart/agent-pipeline'
const PACKAGE_ROOT = join('projects', 'agent-pipeline')

function createPackageNameReader(
  packageNamesByDirectory: Readonly<Record<string, string>>
): (directory: string) => string | undefined {
  return (directory) => packageNamesByDirectory[directory]
}

describe('resolveLocalDirectories', () => {
  it('puts the directories in the package root when it starts there', () => {
    const readPackageName = createPackageNameReader({ [PACKAGE_ROOT]: PACKAGE_NAME })

    const directories = resolveLocalDirectories(PACKAGE_ROOT, PACKAGE_NAME, readPackageName)

    expect(directories).toEqual({
      dataDirectory: join(PACKAGE_ROOT, '.data'),
      workspaceDirectory: join(PACKAGE_ROOT, 'workspace')
    })
  })

  it('finds the package root above the build output of Mastra', () => {
    const outputDirectory = join(PACKAGE_ROOT, '.mastra', 'output')
    const readPackageName = createPackageNameReader({
      [outputDirectory]: 'server',
      [PACKAGE_ROOT]: PACKAGE_NAME
    })

    const directories = resolveLocalDirectories(outputDirectory, PACKAGE_NAME, readPackageName)

    expect(directories).toEqual({
      dataDirectory: join(PACKAGE_ROOT, '.data'),
      workspaceDirectory: join(PACKAGE_ROOT, 'workspace')
    })
  })

  it('fails with a code when no directory above belongs to the package', () => {
    const readPackageName = createPackageNameReader({})

    expect(() => resolveLocalDirectories(PACKAGE_ROOT, PACKAGE_NAME, readPackageName)).toThrow(
      expect.objectContaining({ code: 'PACKAGE_ROOT_NOT_FOUND', startDirectory: PACKAGE_ROOT })
    )
  })
})
