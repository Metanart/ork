import { access } from 'node:fs/promises'
import { join } from 'node:path'

import { isFileSystemError } from '../documents/is-file-system-error.js'

const GIT_ENTRY_NAME = '.git'

export async function isGitRepository(directory: string): Promise<boolean> {
  try {
    await access(join(directory, GIT_ENTRY_NAME))
    return true
  } catch (error) {
    if (isFileSystemError(error, 'ENOENT')) {
      return false
    }
    throw error
  }
}
