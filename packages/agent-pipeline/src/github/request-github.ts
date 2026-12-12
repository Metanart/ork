import type {
  TGithubIssue,
  TGithubIssueResponse,
  TRequestGithubOptions
} from './github-issue.types.js'
import { GithubIssueError } from './github-issue-error.js'

const GITHUB_API_URL = 'https://api.github.com'
const GITHUB_API_VERSION = '2022-11-28'

export async function requestGithub({
  path,
  token,
  fetch: fetchFunction = fetch,
  details
}: TRequestGithubOptions): Promise<Response> {
  try {
    return await fetchFunction(GITHUB_API_URL + path, {
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${token}`,
        'x-github-api-version': GITHUB_API_VERSION
      }
    })
  } catch (error) {
    throw new GithubIssueError(
      'GITHUB_REQUEST_FAILED',
      `GitHub could not be reached for ${path}`,
      details,
      { cause: error }
    )
  }
}

export function readGithubIssue({
  number,
  title,
  body,
  html_url: url,
  labels
}: TGithubIssueResponse): TGithubIssue {
  return {
    number,
    title,
    body: body ?? '',
    url,
    labels: labels.map((label) => (typeof label === 'string' ? label : label.name))
  }
}
