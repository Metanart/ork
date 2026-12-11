import { access, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import type { TTaskRoundsInput } from '@/rounds'
import { openTaskFolder, readTaskJournal } from '@/tasks'
import {
  createGitRepository,
  createReadGivenDocumentAnswer,
  createScriptedRoundAgent,
  createWriteDocumentAnswer,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_FINDINGS,
  FINISH_REPORT,
  GIT_REPOSITORY_BRANCH,
  GIT_REPOSITORY_NOTES_TEXT,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedModel,
  useTemporaryDirectories,
  WRITE_REPORT
} from '@/test-fixtures'

import { createDevelopAndReviewWorkflow } from './create-develop-and-review-workflow.js'

const TASK_ID = 'parse-duration'
const TASK_TEXT = 'Add the function parseDuration to the work folder.'
const NOTES_TEXT = 'The notes of the work folder.'
const ROUND_LIMIT = 3
const FIRST_FINDINGS_TEXT = 'The findings of the first round.'
const SECOND_FINDINGS_TEXT = 'The findings of the second round.'
const READ_NOTES: TScriptedAnswer = {
  toolCalls: [{ toolName: 'mastra_workspace_read_file', input: { path: '/work/notes.txt' } }]
}
const WRITE_DRAFT: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: 'mastra_workspace_write_file',
      input: { path: '/work/draft.txt', content: 'A draft of the developer.' }
    }
  ]
}
const TASK_BRANCH = 'pipeline/parse-duration'
const READ_GIVEN_FINDINGS = createReadGivenDocumentAnswer('findings.md')
const FIRST_REVIEWER_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('findings', FIRST_FINDINGS_TEXT),
  FINISH_FINDINGS,
  SUBMIT_CHANGES_REQUIRED,
  SAY_DONE
]

const SECOND_REVIEWER_ANSWERS: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('findings', SECOND_FINDINGS_TEXT),
  FINISH_FINDINGS,
  SUBMIT_CHANGES_REQUIRED,
  SAY_DONE
]

const createTemporaryDirectory = useTemporaryDirectories()

type TWorkflowRunOptions = {
  readonly developerAnswers?: readonly TScriptedAnswer[]
  readonly developerStepLimit?: number
  readonly reviewerAnswers?: readonly TScriptedAnswer[]
  readonly taskId?: string
  readonly hasWorkDirectory?: boolean
  readonly baseRef?: string
  readonly hasRepository?: boolean
  readonly roundLimit?: number
}

type TWorkflowRun = {
  readonly result: unknown
  readonly runId: string
  readonly tasksDirectory: string
  readonly workDirectory: string
  readonly repositoryDirectory: string
  readonly worktreesDirectory: string
  readonly developerModel: TScriptedModel
  readonly reviewerModel: TScriptedModel
}

async function runWorkflow({
  developerAnswers = DEVELOPER_ANSWERS_WITH_REPORT,
  developerStepLimit,
  reviewerAnswers = REVIEWER_ANSWERS_WITH_APPROVAL,
  taskId = TASK_ID,
  hasWorkDirectory = false,
  baseRef,
  hasRepository = baseRef !== undefined,
  roundLimit = ROUND_LIMIT
}: TWorkflowRunOptions = {}): Promise<TWorkflowRun> {
  const temporaryDirectory = await createTemporaryDirectory()
  const tasksDirectory = join(temporaryDirectory, 'tasks')
  const workDirectory = join(temporaryDirectory, 'work')
  const repositoryDirectory = join(temporaryDirectory, 'repository')
  const worktreesDirectory = join(temporaryDirectory, 'worktrees')
  if (hasRepository) {
    await createGitRepository(repositoryDirectory)
  }
  await mkdir(workDirectory)
  await writeFile(join(workDirectory, 'notes.txt'), NOTES_TEXT)
  const developer = createScriptedRoundAgent(
    'developer',
    developerAnswers,
    developerStepLimit === undefined ? {} : { agentStepLimit: developerStepLimit }
  )
  const reviewer = createScriptedRoundAgent('reviewer', reviewerAnswers)
  const workflow = createDevelopAndReviewWorkflow({
    developer: developer.roundAgent,
    reviewer: reviewer.roundAgent,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    tasksDirectory,
    roundLimit,
    ...(hasRepository ? { worktreeSettings: { repositoryDirectory, worktreesDirectory } } : {})
  })
  const run = await workflow.createRun()
  const result: unknown = await run.start({
    inputData: {
      taskId,
      task: TASK_TEXT,
      ...(hasWorkDirectory ? { workDirectory } : {}),
      ...(baseRef === undefined ? {} : { baseRef })
    }
  })
  return {
    result,
    runId: run.runId,
    tasksDirectory,
    workDirectory,
    repositoryDirectory,
    worktreesDirectory,
    developerModel: developer.scriptedModel,
    reviewerModel: reviewer.scriptedModel
  }
}

async function isThere(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

const NOTHING_STARTED = { developerCallCount: 0, hasTasksDirectory: false }

async function startWithRefusedInput(inputData: TTaskRoundsInput): Promise<typeof NOTHING_STARTED> {
  const temporaryDirectory = await createTemporaryDirectory()
  const tasksDirectory = join(temporaryDirectory, 'tasks')
  const repositoryDirectory = join(temporaryDirectory, 'repository')
  await createGitRepository(repositoryDirectory)
  const developer = createScriptedRoundAgent('developer', DEVELOPER_ANSWERS_WITH_REPORT)
  const workflow = createDevelopAndReviewWorkflow({
    developer: developer.roundAgent,
    reviewer: createScriptedRoundAgent('reviewer', REVIEWER_ANSWERS_WITH_APPROVAL).roundAgent,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    tasksDirectory,
    roundLimit: ROUND_LIMIT,
    worktreeSettings: {
      repositoryDirectory,
      worktreesDirectory: join(temporaryDirectory, 'worktrees')
    }
  })
  const run = await workflow.createRun()
  await run.start({ inputData }).catch(() => undefined)
  return {
    developerCallCount: developer.scriptedModel.prompts.length,
    hasTasksDirectory: await isThere(tasksDirectory)
  }
}

describe('createDevelopAndReviewWorkflow', () => {
  it('ends approved after one round when the reviewer approves the work of the developer', async () => {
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
              { role: 'developer', sessionPath: 'sessions/001-developer' },
              { role: 'reviewer', sessionPath: 'sessions/002-reviewer', verdict: 'approved' }
            ]
          }
        ]
      }
    })
  })

  it('ends not finished with the session of the developer alone when it finished no report', async () => {
    const { result } = await runWorkflow({ developerAnswers: [SAY_DONE] })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        rounds: [{ outcome: 'not-finished', sessions: [{ role: 'developer' }] }]
      }
    })
  })

  it('does not start the reviewer when the developer finished no report', async () => {
    const { reviewerModel } = await runWorkflow({ developerAnswers: [SAY_DONE] })

    expect(reviewerModel.prompts).toHaveLength(0)
  })

  it('ends not finished when the step limit stopped the developer after its report', async () => {
    const { result } = await runWorkflow({ developerStepLimit: 2 })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        rounds: [
          {
            outcome: 'not-finished',
            sessions: [{ role: 'developer', endReason: 'agent-step-limit' }]
          }
        ]
      }
    })
  })

  it('ends not finished when its same steps in a row stopped the developer after its report', async () => {
    const { result } = await runWorkflow({
      developerAnswers: [WRITE_REPORT, FINISH_REPORT, READ_NOTES, READ_NOTES, READ_NOTES],
      hasWorkDirectory: true
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        rounds: [
          {
            outcome: 'not-finished',
            sessions: [{ role: 'developer', endReason: 'repeated-agent-step-limit' }]
          }
        ]
      }
    })
  })

  it('does not start the reviewer when the step limit stopped the developer', async () => {
    const { reviewerModel } = await runWorkflow({ developerStepLimit: 2 })

    expect(reviewerModel.prompts).toHaveLength(0)
  })

  it('gives the work folder of its input to the developer', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [READ_NOTES, SAY_DONE],
      hasWorkDirectory: true
    })

    expect(JSON.stringify(developerModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('gives the work folder of its input to the reviewer', async () => {
    const { reviewerModel } = await runWorkflow({
      reviewerAnswers: [READ_NOTES, SAY_DONE],
      hasWorkDirectory: true
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(NOTES_TEXT)
  })

  it('names the work folder of the task in its result when its input names none', async () => {
    const { result, tasksDirectory } = await runWorkflow()

    expect(result).toMatchObject({
      status: 'success',
      result: { workDirectory: join(tasksDirectory, TASK_ID, 'work') }
    })
  })

  it('names the work folder of its input in its result', async () => {
    const { result, workDirectory } = await runWorkflow({ hasWorkDirectory: true })

    expect(result).toMatchObject({ status: 'success', result: { workDirectory } })
  })

  it('names no branch in its result for a task without a base ref', async () => {
    const { result } = await runWorkflow({ hasRepository: true })

    expect(result).toMatchObject({
      status: 'success',
      result: expect.not.objectContaining({ branch: expect.anything() })
    })
  })

  it('records its id and the id of its run in the journal of the task', async () => {
    const { runId, tasksDirectory } = await runWorkflow()

    const journal = await readTaskJournal(
      await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    )
    expect(journal.filter((record) => record.type === 'session-started')).toMatchObject([
      { runId, workflowId: 'develop-and-review', role: 'developer' },
      { runId, workflowId: 'develop-and-review', role: 'reviewer' }
    ])
  })

  it('fails for a task id that is not a slug', async () => {
    const { result } = await runWorkflow({ taskId: 'Not a slug' })

    expect(result).toMatchObject({ status: 'failed', error: { code: 'INVALID_TASK_ID' } })
  })

  it('starts nothing for a task without a text', async () => {
    expect(await startWithRefusedInput({ taskId: TASK_ID, task: '' })).toEqual(NOTHING_STARTED)
  })

  it('starts nothing for a work folder that is not an absolute path', async () => {
    expect(
      await startWithRefusedInput({ taskId: TASK_ID, task: TASK_TEXT, workDirectory: 'work' })
    ).toEqual(NOTHING_STARTED)
  })

  it('starts nothing for a work folder without a path', async () => {
    expect(
      await startWithRefusedInput({ taskId: TASK_ID, task: TASK_TEXT, workDirectory: '' })
    ).toEqual(NOTHING_STARTED)
  })
})

describe('createDevelopAndReviewWorkflow with a base ref', () => {
  it('runs the developer in a worktree of the base ref', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [READ_NOTES, SAY_DONE],
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(developerModel.prompts[1])).toContain(GIT_REPOSITORY_NOTES_TEXT)
  })

  it('runs the reviewer in the worktree of the task', async () => {
    const { reviewerModel } = await runWorkflow({
      reviewerAnswers: [READ_NOTES, SAY_DONE],
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(reviewerModel.prompts[1])).toContain(GIT_REPOSITORY_NOTES_TEXT)
  })

  it('keeps the files of the developer in the worktree and out of the checkout of the repository', async () => {
    const { repositoryDirectory, worktreesDirectory } = await runWorkflow({
      developerAnswers: [WRITE_DRAFT, ...DEVELOPER_ANSWERS_WITH_REPORT],
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect({
      isInWorktree: await isThere(join(worktreesDirectory, TASK_ID, 'draft.txt')),
      isInRepository: await isThere(join(repositoryDirectory, 'draft.txt'))
    }).toEqual({ isInWorktree: true, isInRepository: false })
  })

  it('names the worktree of the task and its branch in its result', async () => {
    const { result, worktreesDirectory } = await runWorkflow({ baseRef: GIT_REPOSITORY_BRANCH })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        workDirectory: join(worktreesDirectory, TASK_ID),
        branch: TASK_BRANCH
      }
    })
  })

  it('fails for a base ref that the repository does not have', async () => {
    const { result } = await runWorkflow({ baseRef: 'no-such-ref' })

    expect(result).toMatchObject({ status: 'failed', error: { code: 'BASE_REF_NOT_FOUND' } })
  })

  it('starts no agent for a base ref that the repository does not have', async () => {
    const { developerModel } = await runWorkflow({ baseRef: 'no-such-ref' })

    expect(developerModel.prompts).toHaveLength(0)
  })

  it('fails for a base ref together with a work folder', async () => {
    const { result } = await runWorkflow({
      baseRef: GIT_REPOSITORY_BRANCH,
      hasWorkDirectory: true
    })

    expect(result).toMatchObject({
      status: 'failed',
      error: { code: 'ROUND_WORK_FOLDER_CONFLICT' }
    })
  })

  it('fails for a base ref when it was given no repository', async () => {
    const { result } = await runWorkflow({
      baseRef: GIT_REPOSITORY_BRANCH,
      hasRepository: false
    })

    expect(result).toMatchObject({ status: 'failed', error: { code: 'ROUND_REPOSITORY_MISSING' } })
  })

  it('starts nothing for a base ref without a name', async () => {
    expect(await startWithRefusedInput({ taskId: TASK_ID, task: TASK_TEXT, baseRef: '' })).toEqual(
      NOTHING_STARTED
    )
  })
})

describe('createDevelopAndReviewWorkflow with several rounds', () => {
  it('runs another round after the reviewer required changes', async () => {
    const { result } = await runWorkflow({
      developerAnswers: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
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
              { sessionPath: 'sessions/001-developer' },
              { sessionPath: 'sessions/002-reviewer' }
            ]
          },
          {
            outcome: 'approved',
            sessions: [
              { sessionPath: 'sessions/003-developer' },
              { sessionPath: 'sessions/004-reviewer' }
            ]
          }
        ]
      }
    })
  })

  it('gives the findings of a round to the developer of the next round', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [...DEVELOPER_ANSWERS_WITH_REPORT, READ_GIVEN_FINDINGS, SAY_DONE],
      reviewerAnswers: FIRST_REVIEWER_ANSWERS
    })

    expect(JSON.stringify(developerModel.prompts[4])).toContain(FIRST_FINDINGS_TEXT)
  })

  it('gives the findings of a round to the reviewer of the next round', async () => {
    const { reviewerModel } = await runWorkflow({
      developerAnswers: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
      reviewerAnswers: [...FIRST_REVIEWER_ANSWERS, READ_GIVEN_FINDINGS, SAY_DONE]
    })

    expect(JSON.stringify(reviewerModel.prompts[5])).toContain(FIRST_FINDINGS_TEXT)
  })

  it('gives the findings of the latest round to the developer', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        READ_GIVEN_FINDINGS,
        SAY_DONE
      ],
      reviewerAnswers: [...FIRST_REVIEWER_ANSWERS, ...SECOND_REVIEWER_ANSWERS]
    })

    const promptText = JSON.stringify(developerModel.prompts[7])
    expect(promptText).toContain(SECOND_FINDINGS_TEXT)
    expect(promptText).not.toContain(FIRST_FINDINGS_TEXT)
  })

  it('gives the findings of the latest round to the reviewer', async () => {
    const { reviewerModel } = await runWorkflow({
      developerAnswers: [
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        ...DEVELOPER_ANSWERS_WITH_REPORT
      ],
      reviewerAnswers: [
        ...FIRST_REVIEWER_ANSWERS,
        ...SECOND_REVIEWER_ANSWERS,
        READ_GIVEN_FINDINGS,
        SAY_DONE
      ]
    })

    const promptText = JSON.stringify(reviewerModel.prompts[9])
    expect(promptText).toContain(SECOND_FINDINGS_TEXT)
    expect(promptText).not.toContain(FIRST_FINDINGS_TEXT)
  })

  it('runs the developer of the next round in the work folder of its input', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [...DEVELOPER_ANSWERS_WITH_REPORT, READ_NOTES, SAY_DONE],
      reviewerAnswers: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
      hasWorkDirectory: true
    })

    expect(JSON.stringify(developerModel.prompts[4])).toContain(NOTES_TEXT)
  })

  it('ends with changes required at the limit of rounds', async () => {
    const { result } = await runWorkflow({
      developerAnswers: [
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        ...DEVELOPER_ANSWERS_WITH_REPORT
      ],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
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

  it('starts no round beyond the limit of rounds', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        ...DEVELOPER_ANSWERS_WITH_REPORT,
        ...DEVELOPER_ANSWERS_WITH_REPORT
      ],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED
      ],
      roundLimit: 2
    })

    expect(developerModel.prompts).toHaveLength(6)
  })

  it('ends not finished when a later round is not finished', async () => {
    const { result } = await runWorkflow({
      developerAnswers: [...DEVELOPER_ANSWERS_WITH_REPORT, SAY_DONE],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_APPROVAL
      ]
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        rounds: [
          { outcome: 'changes-required' },
          { outcome: 'not-finished', sessions: [{ role: 'developer' }] }
        ]
      }
    })
  })

  it('starts no round after a round that was not finished', async () => {
    const { developerModel } = await runWorkflow({
      developerAnswers: [SAY_DONE, ...DEVELOPER_ANSWERS_WITH_REPORT]
    })

    expect(developerModel.prompts).toHaveLength(1)
  })

  it('records the sessions of all rounds under the id of its run', async () => {
    const { runId, tasksDirectory } = await runWorkflow({
      developerAnswers: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
      reviewerAnswers: [
        ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
        ...REVIEWER_ANSWERS_WITH_APPROVAL
      ]
    })

    const journal = await readTaskJournal(
      await openTaskFolder({ tasksDirectory, taskId: TASK_ID, task: TASK_TEXT })
    )
    expect(journal.filter((record) => record.type === 'session-started')).toMatchObject([
      { runId, number: 1, role: 'developer' },
      { runId, number: 2, role: 'reviewer' },
      { runId, number: 3, role: 'developer' },
      { runId, number: 4, role: 'reviewer' }
    ])
  })
})
