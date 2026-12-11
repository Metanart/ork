import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import type { TGitResult } from './worktree.types.js'
import { WorktreeError } from './worktree-error.js'

const GIT_EXECUTABLE = 'git'
const UNKNOWN_SYSTEM_ERROR_CODE = 'UNKNOWN'
const REPOSITORY_ENVIRONMENT_VARIABLES: readonly string[] = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY'
]

const executeFile = promisify(execFile)

type TEndedGitProcess = {
  readonly code: number
  readonly stdout: string
  readonly stderr: string
}

function isEndedGitProcess(error: unknown): error is TEndedGitProcess {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'number' &&
    'stdout' in error &&
    typeof error.stdout === 'string' &&
    'stderr' in error &&
    typeof error.stderr === 'string'
  )
}

function readSystemErrorCode(error: unknown): string {
  return typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
    ? error.code
    : UNKNOWN_SYSTEM_ERROR_CODE
}

function readEnvironmentWithoutRepository(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      ([variableName]) => !REPOSITORY_ENVIRONMENT_VARIABLES.includes(variableName)
    )
  )
}

export async function runGit(
  directory: string,
  gitArguments: readonly string[]
): Promise<TGitResult> {
  try {
    const { stdout, stderr } = await executeFile(
      GIT_EXECUTABLE,
      ['-C', directory, ...gitArguments],
      { env: readEnvironmentWithoutRepository(), windowsHide: true }
    )
    return { exitCode: 0, output: stdout, errorOutput: stderr }
  } catch (error) {
    if (isEndedGitProcess(error)) {
      return { exitCode: error.code, output: error.stdout, errorOutput: error.stderr }
    }
    throw new WorktreeError('GIT_COMMAND_FAILED', `Git could not be started for ${directory}`, {
      directory,
      command: gitArguments.join(' '),
      systemErrorCode: readSystemErrorCode(error)
    })
  }
}

export async function readGitOutput(
  directory: string,
  gitArguments: readonly string[]
): Promise<string> {
  const { exitCode, output, errorOutput } = await runGit(directory, gitArguments)
  if (exitCode !== 0) {
    throw new WorktreeError(
      'GIT_COMMAND_FAILED',
      `Git ended with the code ${String(exitCode)} for ${directory}: ${errorOutput.trim()}`,
      { directory, command: gitArguments.join(' '), exitCode, errorOutput: errorOutput.trim() }
    )
  }
  return output.trimEnd()
}
