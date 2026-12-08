import { describe, expect, it } from 'vitest'

import { createIssueTaskId, formatIssueTask } from './format-issue-task.js'
import type { TGithubIssue } from './github-issue.types.js'

const ISSUE: TGithubIssue = {
  number: 115,
  title: 'Parse a duration',
  body: 'Turn 1h30m into seconds.\n',
  url: 'https://github.com/metanart/ork/issues/115',
  labels: ['area:agents', 'kind:feature']
}

describe('formatIssueTask', () => {
  it('writes the title, the address, the labels and the body of the issue', () => {
    expect(formatIssueTask(ISSUE)).toBe(
      [
        '# #115 Parse a duration',
        '',
        'Source: https://github.com/metanart/ork/issues/115',
        'Labels: area:agents, kind:feature',
        '',
        'Turn 1h30m into seconds.',
        ''
      ].join('\n')
    )
  })

  it('leaves out the labels of an issue without labels', () => {
    expect(formatIssueTask({ ...ISSUE, labels: [] })).not.toContain('Labels:')
  })

  it('leaves out the body of an issue without a description', () => {
    expect(formatIssueTask({ ...ISSUE, body: '' })).toBe(
      [
        '# #115 Parse a duration',
        '',
        'Source: https://github.com/metanart/ork/issues/115',
        'Labels: area:agents, kind:feature',
        ''
      ].join('\n')
    )
  })
})

describe('createIssueTaskId', () => {
  it('names the task after the number of the issue', () => {
    expect(createIssueTaskId(115)).toBe('issue-115')
  })
})
