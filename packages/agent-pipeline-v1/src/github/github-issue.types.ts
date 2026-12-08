export type TGithubIssue = {
  readonly number: number
  readonly title: string
  readonly body: string
  readonly url: string
  readonly labels: readonly string[]
}

export type TFetchGithubIssueOptions = {
  readonly repository: string
  readonly token: string
  readonly issueNumber: number
  readonly fetch?: typeof fetch
}

export type TGithubIssueErrorCode =
  'GITHUB_REQUEST_FAILED' | 'ISSUE_NOT_FOUND' | 'ISSUE_RESPONSE_INVALID' | 'NOT_AN_ISSUE'

export type TGithubIssueErrorDetails = Readonly<Record<string, string | number>>
