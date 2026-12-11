import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { readGitOutput } from '@/worktrees'

export const GIT_REPOSITORY_BRANCH = 'main'
export const GIT_REPOSITORY_NOTES_TEXT = 'The notes of the repository.'
export const GIT_REPOSITORY_COMMIT_SUBJECT = 'Add the notes of the repository'

const REPOSITORY_SETTINGS = [
  ['user.name', 'Agent Pipeline Tests'],
  ['user.email', 'agent-pipeline-tests@example.com'],
  ['commit.gpgsign', 'false'],
  ['gc.auto', '0']
] as const

export async function createGitRepository(repositoryDirectory: string): Promise<void> {
  await mkdir(repositoryDirectory, { recursive: true })
  await readGitOutput(repositoryDirectory, ['init', '--initial-branch', GIT_REPOSITORY_BRANCH])
  for (const [name, value] of REPOSITORY_SETTINGS) {
    await readGitOutput(repositoryDirectory, ['config', name, value])
  }
  await writeFile(join(repositoryDirectory, 'notes.txt'), GIT_REPOSITORY_NOTES_TEXT)
  await readGitOutput(repositoryDirectory, ['add', '--all'])
  await readGitOutput(repositoryDirectory, ['commit', '--message', GIT_REPOSITORY_COMMIT_SUBJECT])
}

export async function commitGitFile(
  directory: string,
  fileName: string,
  subject: string
): Promise<void> {
  await writeFile(join(directory, fileName), subject)
  await readGitOutput(directory, ['add', '--all'])
  await readGitOutput(directory, ['commit', '--message', subject])
}
