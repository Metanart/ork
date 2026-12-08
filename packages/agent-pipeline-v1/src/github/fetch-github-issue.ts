import { githubIssueResponseSchema } from './github-issue.schemas.js'
import type { TFetchGithubIssueOptions, TGithubIssue } from './github-issue.types.js'
import { GithubIssueError } from './github-issue-error.js'

const GITHUB_API_URL = 'https://api.github.com'
const GITHUB_API_VERSION = '2022-11-28'
const NOT_FOUND_STATUS = 404

async function requestIssue({
  repository,
  token,
  issueNumber,
  fetch: fetchFunction = fetch
}: TFetchGithubIssueOptions): Promise<Response> {
  try {
    return await fetchFunction(
      `${GITHUB_API_URL}/repos/${repository}/issues/${String(issueNumber)}`,
      {
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${token}`,
          'x-github-api-version': GITHUB_API_VERSION
        }
      }
    )
  } catch (error) {
    throw new GithubIssueError(
      'GITHUB_REQUEST_FAILED',
      `GitHub could not be reached for the issue ${String(issueNumber)} of ${repository}`,
      { repository, issueNumber },
      { cause: error }
    )
  }
}

export async function fetchGithubIssue(options: TFetchGithubIssueOptions): Promise<TGithubIssue> {
  const { repository, issueNumber } = options
  const response = await requestIssue(options)
  if (response.status === NOT_FOUND_STATUS) {
    throw new GithubIssueError(
      'ISSUE_NOT_FOUND',
      `The repository ${repository} has no issue ${String(issueNumber)}`,
      { repository, issueNumber }
    )
  }
  if (!response.ok) {
    throw new GithubIssueError(
      'GITHUB_REQUEST_FAILED',
      `GitHub answered ${String(response.status)} for the issue ${String(issueNumber)} of ${repository}`,
      { repository, issueNumber, status: response.status }
    )
  }
  const payload = githubIssueResponseSchema.safeParse(await response.json())
  if (!payload.success) {
    throw new GithubIssueError(
      'ISSUE_RESPONSE_INVALID',
      `GitHub answered with something other than an issue for ${String(issueNumber)}`,
      { repository, issueNumber }
    )
  }
  if (payload.data.pull_request !== undefined) {
    throw new GithubIssueError(
      'NOT_AN_ISSUE',
      `The number ${String(issueNumber)} of ${repository} belongs to a pull request`,
      { repository, issueNumber }
    )
  }
  const { number, title, body, html_url: url, labels } = payload.data
  return {
    number,
    title,
    body: body ?? '',
    url,
    labels: labels.map((label) => (typeof label === 'string' ? label : label.name))
  }
}
