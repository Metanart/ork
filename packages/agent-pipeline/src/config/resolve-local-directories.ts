import { dirname, join } from 'node:path'

import { LocalDirectoriesError } from './local-directories-error.js'
import type { TLocalDirectories, TPackageNameReader } from './resolve-local-directories.types.js'

function findPackageRoot(
  startDirectory: string,
  packageName: string,
  readPackageName: TPackageNameReader
): string {
  let directory = startDirectory
  while (readPackageName(directory) !== packageName) {
    const parentDirectory = dirname(directory)
    if (parentDirectory === directory) {
      throw new LocalDirectoriesError(
        'PACKAGE_ROOT_NOT_FOUND',
        `No directory from ${startDirectory} up holds the package ${packageName}`,
        startDirectory
      )
    }
    directory = parentDirectory
  }
  return directory
}

export function resolveLocalDirectories(
  startDirectory: string,
  packageName: string,
  readPackageName: TPackageNameReader
): TLocalDirectories {
  const packageRoot = findPackageRoot(startDirectory, packageName, readPackageName)
  return {
    dataDirectory: join(packageRoot, '.data'),
    workspaceDirectory: join(packageRoot, 'workspace')
  }
}
