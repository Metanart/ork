export type TLocalDirectories = {
  readonly dataDirectory: string
  readonly workspaceDirectory: string
  readonly worktreesDirectory: string
  readonly repositoryDirectory?: string
  readonly rulesDirectory?: string
}

export type TPackageNameReader = (directory: string) => string | undefined

export type TGitEntry =
  { readonly kind: 'directory' } | { readonly kind: 'file'; readonly gitDirectory: string }

export type TGitEntryReader = (directory: string) => TGitEntry | undefined

export type TResolveLocalDirectoriesOptions = {
  readonly startDirectory: string
  readonly packageName: string
  readonly readPackageName: TPackageNameReader
  readonly readGitEntry: TGitEntryReader
  readonly homeDirectoryOverride?: string
}

export type TLocalDirectoriesErrorCode =
  | 'PACKAGE_ROOT_NOT_FOUND'
  | 'REPOSITORY_ROOT_NOT_FOUND'
  | 'HOME_DIRECTORY_INSIDE_REPOSITORY'
  | 'HOME_DIRECTORY_INVALID'
