export type TGitResult = {
  readonly exitCode: number
  readonly output: string
  readonly errorOutput: string
}

export type TOpenWorktreeOptions = {
  readonly repositoryDirectory: string
  readonly worktreeDirectory: string
  readonly branch: string
  readonly baseRef: string
}

export type TWorktree =
  | {
      readonly worktreeDirectory: string
      readonly branch: string
      readonly baseCommit: string
      readonly isCreated: true
    }
  | {
      readonly worktreeDirectory: string
      readonly branch: string
      readonly isCreated: false
    }

export type TWorktreeErrorCode =
  | 'BASE_REF_NOT_FOUND'
  | 'WORKTREE_DIRECTORY_CONFLICT'
  | 'WORKTREE_BRANCH_EXISTS'
  | 'GIT_COMMAND_FAILED'

export type TWorktreeErrorDetails = Readonly<Record<string, string | number>>
