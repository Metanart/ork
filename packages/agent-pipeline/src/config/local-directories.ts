import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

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
  dirname(fileURLToPath(import.meta.url)),
  PACKAGE_NAME,
  readPackageName
)

mkdirSync(dataDirectory, { recursive: true })
mkdirSync(workspaceDirectory, { recursive: true })
