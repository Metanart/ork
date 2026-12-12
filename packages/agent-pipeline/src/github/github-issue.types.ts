import type { z } from 'zod'

import type { githubIssueResponseSchema } from './github-issue.schemas.js'

export type TGithubIssue = {
  readonly number: number
  readonly title: string
  readonly body: string
  readonly url: string
  readonly labels: readonly string[]
}

export type TGithubIssueResponse = z.infer<typeof githubIssueResponseSchema>

export type TFetchGithubIssueOptions = {
  readonly repository: string
  readonly token: string
  readonly issueNumber: number
  readonly fetch?: typeof fetch
}

export type TFetchOpenGithubIssuesOptions = Omit<TFetchGithubIssueOptions, 'issueNumber'>

export type TRequestGithubOptions = Omit<TFetchOpenGithubIssuesOptions, 'repository'> & {
  readonly path: string
  readonly details: TGithubIssueErrorDetails
}

export type TGithubIssueErrorCode =
  'GITHUB_REQUEST_FAILED' | 'ISSUE_NOT_FOUND' | 'ISSUE_RESPONSE_INVALID' | 'NOT_AN_ISSUE'

export type TGithubIssueErrorDetails = Readonly<Record<string, string | number>>
