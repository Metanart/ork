export type TLocalDirectories = {
  readonly dataDirectory: string
  readonly workspaceDirectory: string
}

export type TPackageNameReader = (directory: string) => string | undefined

export type TLocalDirectoriesErrorCode = 'PACKAGE_ROOT_NOT_FOUND'
