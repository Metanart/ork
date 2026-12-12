import { describe, expect, it } from 'vitest'

import { fetchOpenGithubIssues } from './fetch-open-github-issues.js'

const REPOSITORY = 'metanart/ork'
const TOKEN = 'test-token'

const PARSE_DURATION_PAYLOAD = {
  number: 115,
  title: 'Parse a duration',
  body: 'Turn 1h30m into seconds.',
  html_url: 'https://github.com/metanart/ork/issues/115',
  labels: [{ name: 'area:agents' }]
}

const FORMAT_DURATION_PAYLOAD = {
  number: 116,
  title: 'Format a duration',
  body: null,
  html_url: 'https://github.com/metanart/ork/issues/116',
  labels: []
}

const PULL_REQUEST_PAYLOAD = {
  number: 117,
  title: 'Add parseDuration',
  body: 'Closes #115.',
  html_url: 'https://github.com/metanart/ork/pull/117',
  labels: [],
  pull_request: { url: 'https://api.github.com/repos/metanart/ork/pulls/117' }
}

type TRecordedRequest = {
  readonly url: string
  readonly headers: Headers
}

function createFetch(response: () => Response, requests: TRecordedRequest[] = []): typeof fetch {
  return async (input, init) => {
    requests.push({ url: String(input), headers: new Headers(init?.headers) })
    return response()
  }
}

function respondWithJson(payload: unknown, status = 200): () => Response {
  return () => Response.json(payload, { status })
}

function fetchIssues(fetchFunction: typeof fetch) {
  return fetchOpenGithubIssues({ repository: REPOSITORY, token: TOKEN, fetch: fetchFunction })
}

describe('fetchOpenGithubIssues', () => {
  it('requests the open issues of the repository from the GitHub REST API with the token', async () => {
    const requests: TRecordedRequest[] = []

    await fetchIssues(createFetch(respondWithJson([]), requests))

    expect(requests).toHaveLength(1)
    expect(requests[0]?.url).toBe(
      'https://api.github.com/repos/metanart/ork/issues?state=open&per_page=100'
    )
    expect(requests[0]?.headers.get('authorization')).toBe(`Bearer ${TOKEN}`)
    expect(requests[0]?.headers.get('accept')).toBe('application/vnd.github+json')
  })

  it('returns the open issues in the order of GitHub', async () => {
    const issues = await fetchIssues(
      createFetch(respondWithJson([PARSE_DURATION_PAYLOAD, FORMAT_DURATION_PAYLOAD]))
    )

    expect(issues).toEqual([
      {
        number: 115,
        title: 'Parse a duration',
        body: 'Turn 1h30m into seconds.',
        url: 'https://github.com/metanart/ork/issues/115',
        labels: ['area:agents']
      },
      {
        number: 116,
        title: 'Format a duration',
        body: '',
        url: 'https://github.com/metanart/ork/issues/116',
        labels: []
      }
    ])
  })

  it('leaves out the pull requests that GitHub lists among the issues', async () => {
    const issues = await fetchIssues(
      createFetch(respondWithJson([PARSE_DURATION_PAYLOAD, PULL_REQUEST_PAYLOAD]))
    )

    expect(issues.map(({ number }) => number)).toEqual([115])
  })

  it('fails with GITHUB_REQUEST_FAILED when GitHub refuses the request', async () => {
    const fetchFunction = createFetch(respondWithJson({ message: 'Bad credentials' }, 401))

    await expect(fetchIssues(fetchFunction)).rejects.toMatchObject({
      code: 'GITHUB_REQUEST_FAILED',
      details: { repository: REPOSITORY, status: 401 }
    })
  })

  it('fails with GITHUB_REQUEST_FAILED when GitHub cannot be reached', async () => {
    const fetchFunction: typeof fetch = async () => {
      throw new TypeError('fetch failed')
    }

    await expect(fetchIssues(fetchFunction)).rejects.toMatchObject({
      code: 'GITHUB_REQUEST_FAILED',
      details: { repository: REPOSITORY }
    })
  })

  it('fails with ISSUE_RESPONSE_INVALID when the response is not a list of issues', async () => {
    await expect(
      fetchIssues(createFetch(respondWithJson({ message: 'Unexpected' })))
    ).rejects.toMatchObject({ code: 'ISSUE_RESPONSE_INVALID', details: { repository: REPOSITORY } })
  })
})
