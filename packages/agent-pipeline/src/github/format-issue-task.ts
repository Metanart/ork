import type { TGithubIssue } from './github-issue.types.js'

export function formatIssueTask({ number, title, body, url, labels }: TGithubIssue): string {
  const lines = [`# #${String(number)} ${title}`, '', `Source: ${url}`]
  if (labels.length > 0) {
    lines.push(`Labels: ${labels.join(', ')}`)
  }
  const description = body.trim()
  if (description !== '') {
    lines.push('', description)
  }
  return `${lines.join('\n')}\n`
}

export function createIssueTaskId(issueNumber: number): string {
  return `issue-${String(issueNumber)}`
}
