import { describe, expect, it } from 'vitest'

import { readGithubSettings } from './read-github-settings.js'

describe('readGithubSettings', () => {
  it('reads the repository and the token from the environment', () => {
    const settings = readGithubSettings({
      GITHUB_REPOSITORY: 'metanart/ork',
      GITHUB_TOKEN: 'test-token'
    })

    expect(settings).toEqual({ repository: 'metanart/ork', token: 'test-token' })
  })

  it('fails with GITHUB_SETTINGS_INVALID and names the variable when the token is missing', () => {
    expect(() => readGithubSettings({ GITHUB_REPOSITORY: 'metanart/ork' })).toThrow(
      expect.objectContaining({
        code: 'GITHUB_SETTINGS_INVALID',
        details: { variables: 'GITHUB_TOKEN' }
      })
    )
  })

  it('fails with GITHUB_SETTINGS_INVALID when the token is empty', () => {
    expect(() =>
      readGithubSettings({ GITHUB_REPOSITORY: 'metanart/ork', GITHUB_TOKEN: '' })
    ).toThrow(expect.objectContaining({ code: 'GITHUB_SETTINGS_INVALID' }))
  })

  it.each(['ork', 'metanart/ork/issues', 'https://github.com/metanart/ork'])(
    'fails with GITHUB_SETTINGS_INVALID when the repository is %s instead of owner/name',
    (repository) => {
      expect(() =>
        readGithubSettings({ GITHUB_REPOSITORY: repository, GITHUB_TOKEN: 'test-token' })
      ).toThrow(
        expect.objectContaining({
          code: 'GITHUB_SETTINGS_INVALID',
          details: { variables: 'GITHUB_REPOSITORY' }
        })
      )
    }
  )

  it('names every invalid variable', () => {
    expect(() => readGithubSettings({})).toThrow(
      expect.objectContaining({ details: { variables: 'GITHUB_REPOSITORY, GITHUB_TOKEN' } })
    )
  })
})
