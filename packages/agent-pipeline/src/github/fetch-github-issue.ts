import { githubIssueResponseSchema } from './github-issue.schemas.js'
import type { TFetchGithubIssueOptions, TGithubIssue } from './github-issue.types.js'
import { GithubIssueError } from './github-issue-error.js'
import { readGithubIssue, requestGithub } from './request-github.js'

const NOT_FOUND_STATUS = 404

export async function fetchGithubIssue(options: TFetchGithubIssueOptions): Promise<TGithubIssue> {
  const { repository, issueNumber } = options
  const response = await requestGithub({
    ...options,
    path: `/repos/${repository}/issues/${String(issueNumber)}`,
    details: { repository, issueNumber }
  })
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
  return readGithubIssue(payload.data)
}
