import { describe, expect, it } from 'vitest'

import { fetchGithubIssue } from './fetch-github-issue.js'

const REPOSITORY = 'metanart/ork'
const TOKEN = 'test-token'

const issuePayload = {
  number: 115,
  title: 'Parse a duration',
  body: 'Turn 1h30m into seconds.',
  html_url: 'https://github.com/metanart/ork/issues/115',
  labels: [{ name: 'area:agents' }, { name: 'kind:feature' }]
}

interface IRecordedRequest {
  readonly url: string
  readonly headers: Headers
}

function createFetch(response: () => Response, requests: IRecordedRequest[] = []): typeof fetch {
  return async (input, init) => {
    requests.push({ url: String(input), headers: new Headers(init?.headers) })
    return response()
  }
}

function respondWithJson(payload: unknown, status = 200): () => Response {
  return () => Response.json(payload, { status })
}

function fetchIssue(fetchFunction: typeof fetch) {
  return fetchGithubIssue({
    repository: REPOSITORY,
    token: TOKEN,
    issueNumber: 115,
    fetch: fetchFunction
  })
}

describe('fetchGithubIssue', () => {
  it('requests the issue of the repository from the GitHub REST API with the token', async () => {
    const requests: IRecordedRequest[] = []

    await fetchIssue(createFetch(respondWithJson(issuePayload), requests))

    expect(requests).toHaveLength(1)
    expect(requests[0]?.url).toBe('https://api.github.com/repos/metanart/ork/issues/115')
    expect(requests[0]?.headers.get('authorization')).toBe(`Bearer ${TOKEN}`)
    expect(requests[0]?.headers.get('accept')).toBe('application/vnd.github+json')
  })

  it('returns the number, the title, the body, the address and the label names of the issue', async () => {
    const issue = await fetchIssue(createFetch(respondWithJson(issuePayload)))

    expect(issue).toEqual({
      number: 115,
      title: 'Parse a duration',
      body: 'Turn 1h30m into seconds.',
      url: 'https://github.com/metanart/ork/issues/115',
      labels: ['area:agents', 'kind:feature']
    })
  })

  it('returns an empty body for an issue without a description', async () => {
    const issue = await fetchIssue(createFetch(respondWithJson({ ...issuePayload, body: null })))

    expect(issue.body).toBe('')
  })

  it('fails with ISSUE_NOT_FOUND when GitHub has no such issue', async () => {
    const fetchFunction = createFetch(respondWithJson({ message: 'Not Found' }, 404))

    await expect(fetchIssue(fetchFunction)).rejects.toMatchObject({
      code: 'ISSUE_NOT_FOUND',
      details: { repository: REPOSITORY, issueNumber: 115 }
    })
  })

  it('fails with GITHUB_REQUEST_FAILED when GitHub refuses the request', async () => {
    const fetchFunction = createFetch(respondWithJson({ message: 'Bad credentials' }, 401))

    await expect(fetchIssue(fetchFunction)).rejects.toMatchObject({
      code: 'GITHUB_REQUEST_FAILED',
      details: { repository: REPOSITORY, issueNumber: 115, status: 401 }
    })
  })

  it('fails with GITHUB_REQUEST_FAILED when GitHub cannot be reached', async () => {
    const fetchFunction: typeof fetch = async () => {
      throw new TypeError('fetch failed')
    }

    await expect(fetchIssue(fetchFunction)).rejects.toMatchObject({
      code: 'GITHUB_REQUEST_FAILED',
      details: { repository: REPOSITORY, issueNumber: 115 }
    })
  })

  it('fails with NOT_AN_ISSUE when the number belongs to a pull request', async () => {
    const pullRequestPayload = { ...issuePayload, pull_request: { url: 'https://example.test' } }

    await expect(
      fetchIssue(createFetch(respondWithJson(pullRequestPayload)))
    ).rejects.toMatchObject({ code: 'NOT_AN_ISSUE', details: { issueNumber: 115 } })
  })

  it('fails with ISSUE_RESPONSE_INVALID when the response is not an issue', async () => {
    await expect(
      fetchIssue(createFetch(respondWithJson({ message: 'Unexpected' })))
    ).rejects.toMatchObject({ code: 'ISSUE_RESPONSE_INVALID', details: { issueNumber: 115 } })
  })
})
