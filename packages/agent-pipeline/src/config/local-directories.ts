import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { resolveLocalDirectories } from './resolve-local-directories.js'

const PACKAGE_NAME = '@metanart/agent-pipeline'

function readPackageName(directory: string): string | undefined {
  const packageFile = join(directory, 'package.json')
  if (!existsSync(packageFile)) {
    return undefined
  }
  const packageJson: unknown = JSON.parse(readFileSync(packageFile, 'utf8'))
  if (typeof packageJson !== 'object' || packageJson === null || !('name' in packageJson)) {
    return undefined
  }
  return typeof packageJson.name === 'string' ? packageJson.name : undefined
}

export const { dataDirectory, workspaceDirectory } = resolveLocalDirectories(
  process.cwd(),
  PACKAGE_NAME,
  readPackageName
)

mkdirSync(dataDirectory, { recursive: true })
mkdirSync(workspaceDirectory, { recursive: true })
