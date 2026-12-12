export type TGithubSettings = {
  readonly repository: string
  readonly token: string
}

export type TEnvironment = Readonly<Record<string, string | undefined>>

export type TGithubSettingsErrorCode = 'GITHUB_SETTINGS_INVALID'
