import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { openTaskFolder, readTaskJournal } from '@/tasks'
import {
  createGitRepository,
  createReadGivenDocumentAnswer,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_DESIGN,
  GIT_REPOSITORY_BRANCH,
  GIT_REPOSITORY_NOTES_TEXT,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
  SAY_DONE,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories
} from '@/test-fixtures'

import { createDesignThenDevelopWorkflow } from './create-design-then-develop-workflow.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const TASK_BRANCH = 'pipeline/parse-duration'
const ROUND_LIMIT = 3
const FIRST_DESIGN_TEXT = 'The design of the first round.'
const SECOND_DESIGN_TEXT = 'The design of the second round.'
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}
const READ_GIVEN_DESIGN = createReadGivenDocumentAnswer('design.md')
const DESIGN_REVIEW_CALL_COUNT = REVIEWER_ANSWERS_WITH_APPROVAL.length
const DEVELOPER_ROUND_CALL_COUNT = DEVELOPER_ANSWERS_WITH_REPORT.length

function createArchitectAnswers(designText: string): readonly TScriptedAnswer[] {
  return [createWriteDocumentAnswer('design', designText), FINISH_DESIGN, SAY_DONE]
}

const createTemporaryDirectory = useTemporaryDirectories()

type TWorkflowRunOptions = {
  readonly architectAnswers?: readonly TScriptedAnswer[]
  readonly developerAnswers?: readonly TScriptedAnswer[]
  readonly reviewerAnswers?: readonly TScriptedAnswer[]
  readonly baseRef?: string
  readonly roundLimit?: number
}

type TWorkflowRun = {
  readonly result: unknown
  readonly runId: string
  readonly tasksDirectory: string
  readonly developerModel: TScriptedModel
  readonly reviewerModel: TScriptedModel
}

async function runWorkflow({
  architectAnswers = createArchitectAnswers(FIRST_DESIGN_TEXT),
  developerAnswers = DEVELOPER_ANSWERS_WITH_REPORT,
  reviewerAnswers = [...REVIEWER_ANSWERS_WITH_APPROVAL, ...REVIEWER_ANSWERS_WITH_APPROVAL],
  baseRef,
  roundLimit = ROUND_LIMIT
}: TWorkflowRunOptions = {}): Promise<TWorkflowRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const tasksDirectory = join(temporaryDirectory, 'tasks')
  const repositoryDirectory = join(temporaryDirectory, 'repository')
  if (baseRef !== undefined) {
    await createGitRepository(repositoryDirectory)
  }
  const developer = createScriptedRoundAgent('developer', developerAnswers)
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  const workflow = createDesignThenDevelopWorkflow({
    architect: createScriptedRoundAgent('architect', architectAnswers).roundAgent,
    developer: developer.roundAgent,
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
    developerModel: developer.scriptedModel,
    reviewerModel: reviewer.scriptedModel
  }
}

describe('createDesignThenDevelopWorkflow', () => {
  it('develops the task after the reviewer approves its design', async () => {
    const { result, tasksDirectory } = await runWorkflow()

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        taskDirectory: join(tasksDirectory, TASK_ID),
        designRounds: [
          {
            outcome: 'approved',
            sessions: [
              { role: 'architect', sessionPath: 'sessions/001-architect' },
              { role: 'reviewer', sessionPath: 'sessions/002-reviewer' }
            ]
          }
        ],
        developRounds: [
          {
            outcome: 'approved',
            sessions: [
              { role: 'developer', sessionPath: 'sessions/003-developer' },
              { role: 'reviewer', sessionPath: 'sessions/004-reviewer' }
            ]
          }
        ]
      }
    })
  })

  it('gives the approved design to the developer', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [READ_GIVEN_DESIGN, ...DEVELOPER_ANSWERS_WITH_REPORT]
    })

    expect(JSON.stringify(developerModel.prompts[1])).toContain(FIRST_DESIGN_TEXT)
  })

  it('gives the design of the last design round to the developer', async () => {
    const { developerModel } = await runWorkflow({
      architectAnswers: [
        ...createArchitectAnswers(FIRST_DESIGN_TEXT),
        ...createArchitectAnswers(SECOND_DESIGN_TEXT)
      ],
      developerAnswers: [READ_GIVEN_DESIGN, ...DEVELOPER_ANSWERS_WITH_REPORT],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_APPROVAL,
        ...REVIEWER_ANSWERS_WITH_APPROVAL
      ]
    })

    const promptText = JSON.stringify(developerModel.prompts[1])
    expect(promptText).toContain(SECOND_DESIGN_TEXT)
    expect(promptText).not.toContain(FIRST_DESIGN_TEXT)
  })

  it('gives the approved design to the reviewer of the work', async () => {
    const { reviewerModel } = await runWorkflow({
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_APPROVAL,
        READ_GIVEN_DESIGN,
        ...REVIEWER_ANSWERS_WITH_APPROVAL
      ]
    })

    expect(JSON.stringify(reviewerModel.prompts[DESIGN_REVIEW_CALL_COUNT + 1])).toContain(
      FIRST_DESIGN_TEXT
    )
  })

  it('records the sessions of both cycles with its id in the journal of the task', async () => {
    const { runId, tasksDirectory } = await runWorkflow()

    const journal = await readTaskJournal(
      await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    )
    expect(journal.filter((record) => record.type === 'session-started')).toMatchObject([
      { runId, workflowId: 'design-then-develop', role: 'architect' },
      { runId, workflowId: 'design-then-develop', role: 'reviewer' },
      { runId, workflowId: 'design-then-develop', role: 'developer' },
      { runId, workflowId: 'design-then-develop', role: 'reviewer' }
    ])
  })
})

describe('createDesignThenDevelopWorkflow when the design is not approved', () => {
  it('ends with the outcome of the design at the limit of rounds without development', async () => {
    const { result } = await runWorkflow({
      reviewerAnswers: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
      roundLimit: 1
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'changes-required',
        designRounds: [{ outcome: 'changes-required' }],
        developRounds: []
      }
    })
  })

  it('does not start the developer', async () => {
    const { developerModel } = await runWorkflow({
      reviewerAnswers: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
      roundLimit: 1
    })

    expect(developerModel.prompts).toHaveLength(0)
  })

  it('ends not finished without development when the architect finished no design', async () => {
    const { result } = await runWorkflow({ architectAnswers: [SAY_DONE] })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        designRounds: [{ outcome: 'not-finished' }],
        developRounds: []
      }
    })
  })
})

describe('createDesignThenDevelopWorkflow with several rounds', () => {
  it('limits the rounds of each cycle on its own', async () => {
    const { result } = await runWorkflow({
      architectAnswers: [
        ...createArchitectAnswers(FIRST_DESIGN_TEXT),
        ...createArchitectAnswers(SECOND_DESIGN_TEXT)
      ],
      developerAnswers: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_APPROVAL,
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_APPROVAL
      ],
      roundLimit: 2
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        designRounds: [{ outcome: 'changes-required' }, { outcome: 'approved' }],
        developRounds: [{ outcome: 'changes-required' }, { outcome: 'approved' }]
      }
    })
  })

  it('gives the design to the developer of a repeated round', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        READ_GIVEN_DESIGN,
        ...DEVELOPER_ANSWERS_WITH_REPORT
      ],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_APPROVAL,
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_APPROVAL
      ]
    })

    expect(JSON.stringify(developerModel.prompts[DEVELOPER_ROUND_CALL_COUNT + 1])).toContain(
      FIRST_DESIGN_TEXT
    )
  })
})

describe('createDesignThenDevelopWorkflow with a base ref', () => {
  it('runs the developer in the worktree of the task', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [READ_NOTES, ...DEVELOPER_ANSWERS_WITH_REPORT],
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(developerModel.prompts[1])).toContain(GIT_REPOSITORY_NOTES_TEXT)
  })

  it('names the branch of the task in its result', async () => {
    const { result } = await runWorkflow({ baseRef: GIT_REPOSITORY_BRANCH })

    expect(result).toMatchObject({ status: 'success', result: { branch: TASK_BRANCH } })
  })
})
