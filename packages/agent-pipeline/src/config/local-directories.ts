import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { resolveLocalDirectories } from './resolve-local-directories.js'
import type { TGitEntry } from './resolve-local-directories.types.js'

const PACKAGE_NAME = '@metanart/agent-pipeline'
const GIT_DIRECTORY_PREFIX = 'gitdir:'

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

function readGitEntry(directory: string): TGitEntry | undefined {
  const gitPath = join(directory, '.git')
  if (!existsSync(gitPath)) {
    return undefined
  }
  if (statSync(gitPath).isDirectory()) {
    return { kind: 'directory' }
  }
  const gitFile = readFileSync(gitPath, 'utf8').trim()
  if (!gitFile.startsWith(GIT_DIRECTORY_PREFIX)) {
    return undefined
  }
  return { kind: 'file', gitDirectory: gitFile.slice(GIT_DIRECTORY_PREFIX.length).trim() }
}

const homeDirectoryOverride = process.env.AGENT_PIPELINE_HOME?.trim()

export const {
  dataDirectory,
  workspaceDirectory,
  worktreesDirectory,
  repositoryDirectory,
  rulesDirectory
} = resolveLocalDirectories({
  startDirectory: dirname(fileURLToPath(import.meta.url)),
  packageName: PACKAGE_NAME,
  readPackageName,
  readGitEntry,
  ...(homeDirectoryOverride ? { homeDirectoryOverride } : {})
})

mkdirSync(dataDirectory, { recursive: true })
mkdirSync(workspaceDirectory, { recursive: true })
