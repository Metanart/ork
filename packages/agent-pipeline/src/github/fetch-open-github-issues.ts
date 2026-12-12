import { githubIssueListResponseSchema } from './github-issue.schemas.js'
import type { TFetchOpenGithubIssuesOptions, TGithubIssue } from './github-issue.types.js'
import { GithubIssueError } from './github-issue-error.js'
import { readGithubIssue, requestGithub } from './request-github.js'

const OPEN_ISSUES_QUERY = '?state=open&per_page=100'

export async function fetchOpenGithubIssues(
  options: TFetchOpenGithubIssuesOptions
): Promise<TGithubIssue[]> {
  const { repository } = options
  const response = await requestGithub({
    ...options,
    path: `/repos/${repository}/issues${OPEN_ISSUES_QUERY}`,
    details: { repository }
  })
  if (!response.ok) {
    throw new GithubIssueError(
      'GITHUB_REQUEST_FAILED',
      `GitHub answered ${String(response.status)} for the open issues of ${repository}`,
      { repository, status: response.status }
    )
  }
  const payload = githubIssueListResponseSchema.safeParse(await response.json())
  if (!payload.success) {
    throw new GithubIssueError(
      'ISSUE_RESPONSE_INVALID',
      `GitHub answered with something other than a list of issues for ${repository}`,
      { repository }
    )
  }
  return payload.data
    .filter((issueResponse) => issueResponse.pull_request === undefined)
    .map(readGithubIssue)
}
