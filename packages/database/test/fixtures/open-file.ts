import { execFileSync } from 'node:child_process'
import { readdirSync, readlinkSync, realpathSync, renameSync } from 'node:fs'
import { join } from 'node:path'

const busyErrorCodes: ReadonlySet<unknown> = new Set(['EBUSY', 'EPERM', 'EACCES'])

const descriptorDirectory = '/proc/self/fd'

function isBusyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error
    ? busyErrorCodes.has(error.code)
    : false
}

function isFileOpenOnWindows(path: string): boolean {
  const movedPath = `${path}.moved`
  try {
    renameSync(path, movedPath)
  } catch (error) {
    if (isBusyError(error)) {
      return true
    }
    throw error
  }
  renameSync(movedPath, path)
  return false
}

function findDescriptorTarget(descriptor: string): string | undefined {
  try {
    return readlinkSync(join(descriptorDirectory, descriptor))
  } catch {
    return undefined
  }
}

function isFileOpenOnLinux(path: string): boolean {
  const filePath = realpathSync(path)
  return readdirSync(descriptorDirectory).some(
    (descriptor) => findDescriptorTarget(descriptor) === filePath
  )
}

function isFileOpenOnMacOS(path: string): boolean {
  const filePath = realpathSync(path)
  const openFiles = execFileSync('lsof', ['-Fn', '-p', String(process.pid)], { encoding: 'utf8' })
  return openFiles.split('\n').some((line) => line === `n${filePath}`)
}

export function isFileOpen(path: string): boolean {
  if (process.platform === 'win32') {
    return isFileOpenOnWindows(path)
  }
  if (process.platform === 'linux') {
    return isFileOpenOnLinux(path)
  }
  return isFileOpenOnMacOS(path)
}
