import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { openTaskFolder, readTaskJournal } from '@/tasks'
import {
  ARCHITECT_ANSWERS_WITH_DESIGN,
  createGitRepository,
  createReadGivenDocumentAnswer,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_FINDINGS,
  GIT_REPOSITORY_BRANCH,
  GIT_REPOSITORY_NOTES_TEXT,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories
} from '@/test-fixtures'

import { createDesignAndReviewWorkflow } from './create-design-and-review-workflow.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const ROUND_LIMIT = 3
const FIRST_FINDINGS_TEXT = 'The findings of the first round.'
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}
const FIRST_REVIEWER_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('findings', FIRST_FINDINGS_TEXT),
  FINISH_FINDINGS,
  SUBMIT_CHANGES_REQUIRED,
  SAY_DONE
]

const createTemporaryDirectory = useTemporaryDirectories()

type TWorkflowRunOptions = {
  readonly architectAnswers?: readonly TScriptedAnswer[]
  readonly reviewerAnswers?: readonly TScriptedAnswer[]
  readonly baseRef?: string
  readonly roundLimit?: number
}

type TWorkflowRun = {
  readonly result: unknown
  readonly runId: string
  readonly tasksDirectory: string
  readonly architectModel: TScriptedModel
  readonly reviewerModel: TScriptedModel
}

async function runWorkflow({
  architectAnswers = ARCHITECT_ANSWERS_WITH_DESIGN,
  reviewerAnswers = REVIEWER_ANSWERS_WITH_APPROVAL,
  baseRef,
  roundLimit = ROUND_LIMIT
}: TWorkflowRunOptions = {}): Promise<TWorkflowRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const tasksDirectory = join(temporaryDirectory, 'tasks')
  const repositoryDirectory = join(temporaryDirectory, 'repository')
  if (baseRef !== undefined) {
    await createGitRepository(repositoryDirectory)
  }
  const architect = createScriptedRoundAgent('architect', architectAnswers)
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  const workflow = createDesignAndReviewWorkflow({
    architect: architect.roundAgent,
    reviewer: reviewer.roundAgent,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    tasksDirectory,
    roundLimit,
    ...(baseRef === undefined
      ? {}
      : {
          worktreeSettings: {
            repositoryDirectory,
            worktreesDirectory: join(temporaryDirectory, 'worktrees')
          }
        })
  })
  const run = await workflow.createRun()
  const result: unknown = await run.start({
    inputData: { taskId: TASK_ID, task: TASK_TEXT, ...(baseRef === undefined ? {} : { baseRef }) }
  })
  return {
    result,
    runId: run.runId,
    tasksDirectory,
    architectModel: architect.scriptedModel,
    reviewerModel: reviewer.scriptedModel
  }
}

describe('createDesignAndReviewWorkflow', () => {
  it('ends approved after one round when the reviewer approves the design of the architect', async () => {
    const { result, tasksDirectory } = await runWorkflow()

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        taskDirectory: join(tasksDirectory, TASK_ID),
        rounds: [
          {
            outcome: 'approved',
            sessions: [
              {
                role: 'architect',
                sessionPath: 'sessions/001-architect',
                finishedDocuments: [
                  { kind: 'design', path: 'sessions/001-architect/documents/design.md' }
                ]
              },
              { role: 'reviewer', sessionPath: 'sessions/002-reviewer', verdict: 'approved' }
            ]
          }
        ]
      }
    })
  })

  it('ends not finished with the session of the architect alone when it finished no design', async () => {
    const { result } = await runWorkflow({ architectAnswers: [SAY_DONE] })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        rounds: [{ outcome: 'not-finished', sessions: [{ role: 'architect' }] }]
      }
    })
  })

  it('records its id and the id of its run in the journal of the task', async () => {
    const { runId, tasksDirectory } = await runWorkflow()

    const journal = await readTaskJournal(
      await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    )
    expect(journal.filter((record) => record.type === 'session-started')).toMatchObject([
      { runId, workflowId: 'design-and-review', role: 'architect' },
      { runId, workflowId: 'design-and-review', role: 'reviewer' }
    ])
  })
})

describe('createDesignAndReviewWorkflow with a base ref', () => {
  it('runs the architect in a worktree of the base ref', async () => {
    const { architectModel } = await runWorkflow({
      architectAnswers: [READ_NOTES, SAY_DONE],
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(architectModel.prompts[1])).toContain(GIT_REPOSITORY_NOTES_TEXT)
  })

  it('runs the reviewer in the worktree of the task', async () => {
    const { reviewerModel } = await runWorkflow({
      reviewerAnswers: [READ_NOTES, SAY_DONE],
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(GIT_REPOSITORY_NOTES_TEXT)
  })
})

describe('createDesignAndReviewWorkflow with several rounds', () => {
  it('runs another round after the reviewer required changes', async () => {
    const { result } = await runWorkflow({
      architectAnswers: [...ARCHITECT_ANSWERS_WITH_DESIGN, ...ARCHITECT_ANSWERS_WITH_DESIGN],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_APPROVAL
      ]
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        rounds: [
          {
            outcome: 'changes-required',
            sessions: [
              { sessionPath: 'sessions/001-architect' },
              { sessionPath: 'sessions/002-reviewer' }
            ]
          },
          {
            outcome: 'approved',
            sessions: [
              { sessionPath: 'sessions/003-architect' },
              { sessionPath: 'sessions/004-reviewer' }
            ]
          }
        ]
      }
    })
  })

  it('gives the findings of a round to the architect of the next round', async () => {
    const { architectModel } = await runWorkflow({
      architectAnswers: [
        ...ARCHITECT_ANSWERS_WITH_DESIGN,
        createReadGivenDocumentAnswer('findings.md'),
        SAY_DONE
      ],
      reviewerAnswers: FIRST_REVIEWER_ANSWERS
    })

    expect(JSON.stringify(architectModel.prompts[4])).toContain(FIRST_FINDINGS_TEXT)
  })

  it('ends with changes required at the limit of rounds', async () => {
    const { result } = await runWorkflow({
      architectAnswers: [...ARCHITECT_ANSWERS_WITH_DESIGN, ...ARCHITECT_ANSWERS_WITH_DESIGN],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED
      ],
      roundLimit: 2
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'changes-required',
        rounds: [{ outcome: 'changes-required' }, { outcome: 'changes-required' }]
      }
    })
  })
})
