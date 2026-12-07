import { GithubSettingsError } from './github-settings-error.js'
import { githubEnvironmentSchema } from './read-github-settings.schemas.js'
import type { TEnvironment, TGithubSettings } from './read-github-settings.types.js'

export function readGithubSettings(environment: TEnvironment): TGithubSettings {
  const settings = githubEnvironmentSchema.safeParse(environment)
  if (!settings.success) {
    const variables = [...new Set(settings.error.issues.map((issue) => String(issue.path[0])))]
      .sort()
      .join(', ')
    throw new GithubSettingsError(
      'GITHUB_SETTINGS_INVALID',
      `Set ${variables} in packages/agent-pipeline/.env: GITHUB_REPOSITORY as owner/name and GITHUB_TOKEN as a token that can read its issues`,
      { variables }
    )
  }
  return { repository: settings.data.GITHUB_REPOSITORY, token: settings.data.GITHUB_TOKEN }
}
