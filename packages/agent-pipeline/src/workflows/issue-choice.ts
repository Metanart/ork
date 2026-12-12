import type { TGithubIssue } from '@/github'

const ISSUE_CHOICE_PREFIX = '#'

export function formatIssueChoice({ number, title }: TGithubIssue): string {
  return `${ISSUE_CHOICE_PREFIX}${String(number)} ${title}`
}

export function readIssueChoiceNumber(issueChoice: string): number {
  return Number.parseInt(issueChoice.slice(ISSUE_CHOICE_PREFIX.length), 10)
}
