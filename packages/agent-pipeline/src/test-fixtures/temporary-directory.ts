import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach } from 'vitest'

function releaseUnreachableFileHandles(): void {
  if (typeof globalThis.gc !== 'function') {
    throw new Error('The tests of agent-pipeline need the Node.js option --expose-gc')
  }
  globalThis.gc()
}

export function useTemporaryDirectories(): () => Promise<string> {
  const temporaryDirectories: string[] = []

  afterEach(async () => {
    const directoriesToRemove = temporaryDirectories.splice(0)
    releaseUnreachableFileHandles()
    await Promise.all(
      directoriesToRemove.map((directory) => rm(directory, { recursive: true, force: true }))
    )
  })

  return async () => {
    const temporaryDirectory = await mkdtemp(join(tmpdir(), 'agent-pipeline-'))
    temporaryDirectories.push(temporaryDirectory)
    return temporaryDirectory
  }
}
