import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Agent } from '@mastra/core/agent'

import { GithubIssueError, type TGithubIssue } from '@/github'
import { REPORT_TEXT, REVIEW_TEXT } from '@/test/fixtures/contract-file-texts.js'
import { createScriptedModel, type TScriptedReply } from '@/test/fixtures/scripted-model.js'
import { resolveSessionWorkspace } from '@/workspaces'

import { createDevelopIssueWorkflow } from './develop-issue-workflow.js'

type TSpecialty = 'logic' | 'ui' | 'database'

interface IWorkflowRunOptions {
  readonly readIssue?: (issueNumber: number) => Promise<TGithubIssue>
  readonly developerReplies?: readonly TScriptedReply[]
}

const ISSUE: TGithubIssue = {
  number: 115,
  title: 'Parse a duration',
  body: 'Turn 1h30m into seconds.',
  url: 'https://github.com/metanart/ork/issues/115',
  labels: ['area:agents']
}

const ISSUE_TASK = [
  '# #115 Parse a duration',
  '',
  'Source: https://github.com/metanart/ork/issues/115',
  'Labels: area:agents',
  '',
  'Turn 1h30m into seconds.',
  ''
].join('\n')

function writeFileCall(path: string, content: string): TScriptedReply {
  return { toolName: 'mastra_workspace_write_file', toolInput: { path, content } }
}

const developerSession: readonly TScriptedReply[] = [
  writeFileCall('/session/report.md', REPORT_TEXT),
  JSON.stringify({ status: 'done' })
]
const approval: readonly TScriptedReply[] = [
  writeFileCall('/session/review.md', REVIEW_TEXT),
  JSON.stringify({ verdict: 'approve' })
]

let tasksDirectory: string

beforeEach(async () => {
  tasksDirectory = await mkdtemp(join(tmpdir(), 'develop-issue-'))
})

afterEach(async () => {
  await rm(tasksDirectory, { recursive: true, force: true })
})

function createAgentsBySpecialty(
  role: 'developer' | 'reviewer',
  replies: readonly TScriptedReply[]
): Record<TSpecialty, Agent> {
  const createAgent = (specialty: TSpecialty) =>
    new Agent({
      id: `${specialty}-${role}-agent`,
      name: `${specialty} ${role}`,
      instructions: 'Work on the task.',
      model: createScriptedModel(replies, []),
      workspace: resolveSessionWorkspace(role === 'developer' ? 'read-write' : 'read-only'),
      defaultOptions: { maxSteps: 2 }
    })
  return { logic: createAgent('logic'), ui: createAgent('ui'), database: createAgent('database') }
}

async function runWorkflow({
  readIssue = async () => ISSUE,
  developerReplies = developerSession
}: IWorkflowRunOptions = {}) {
  const workflow = createDevelopIssueWorkflow({
    readIssue,
    developerAgentsBySpecialty: createAgentsBySpecialty('developer', developerReplies),
    reviewerAgentsBySpecialty: createAgentsBySpecialty('reviewer', approval),
    tasksDirectory,
    maxReviewRounds: 1,
    maxDeveloperSessions: 1,
    maxTaskSessions: 10
  })
  const run = await workflow.createRun()
  const result = await run.start({
    inputData: { issueNumber: 115, specialty: 'logic', targetPaths: ['packages/agent-pipeline'] }
  })
  return {
    status: result.status,
    output: result.status === 'success' ? result.result : undefined,
    error: result.status === 'failed' ? result.error : undefined
  }
}

describe('createDevelopIssueWorkflow', () => {
  it('develops and reviews the issue as a task named after its number', async () => {
    const { status, output } = await runWorkflow()

    expect(status).toBe('success')
    expect(output).toEqual({
      taskId: 'issue-115',
      taskDirectory: join(tasksDirectory, 'issue-115'),
      specialty: 'logic',
      round: 1,
      developerSessionCount: 1,
      verdict: 'approve',
      reviewPath: 'sessions/002-logic-reviewer-agent/review.md'
    })
  })

  it('reads the issue with the number of the input', async () => {
    const issueNumbers: number[] = []

    await runWorkflow({
      readIssue: async (issueNumber) => {
        issueNumbers.push(issueNumber)
        return ISSUE
      }
    })

    expect(issueNumbers).toEqual([115])
  })

  it('writes the title, the address, the labels and the body of the issue into the task file', async () => {
    await runWorkflow()

    const task = await readFile(join(tasksDirectory, 'issue-115', 'task', 'task.md'), 'utf8')
    expect(task).toBe(ISSUE_TASK)
  })

  it('fails with the code of the GitHub error when the issue cannot be read', async () => {
    const { status, error } = await runWorkflow({
      readIssue: async (issueNumber) => {
        throw new GithubIssueError('ISSUE_NOT_FOUND', 'No such issue', { issueNumber })
      }
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({ code: 'ISSUE_NOT_FOUND', details: { issueNumber: 115 } })
  })

  it('fails with the code of the develop-and-review error when the development fails', async () => {
    const { status, error } = await runWorkflow({
      developerReplies: [JSON.stringify({ status: 'done' })]
    })

    expect(status).toBe('failed')
    expect(error).toMatchObject({
      code: 'CONTRACT_FILE_MISSING',
      details: { agentId: 'logic-developer-agent', kind: 'report' }
    })
  })
})
