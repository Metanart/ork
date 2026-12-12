import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  buildPipelinePreset,
  type TPipelinePresetDefinition,
  type TPipelineWorkStepPresetDefinition
} from '@metanart/agent-pipeline-builder'

import { GithubIssueError, type TGithubIssue } from '@/github'
import { describeTaskFolder, readTaskJournal } from '@/tasks'
import {
  createGitRepository,
  createReadGivenDocumentAnswer,
  createScriptedPipelineAgents,
  createWriteDocumentAnswer,
  DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
  DEVELOPER_ANSWERS_WITH_REPORT,
  DOCUMENT_KIND_PRESET_BY_KIND,
  FINISH_DESIGN,
  FINISH_FINDINGS,
  FINISH_HANDOVER,
  FINISH_REPORT,
  GIT_REPOSITORY_BRANCH,
  GIT_REPOSITORY_NOTES_TEXT,
  REVIEWER_ANSWERS_WITH_APPROVAL,
  REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
  SAY_DONE,
  SUBMIT_CHANGES_REQUIRED,
  type TScriptedAnswer,
  type TScriptedAnswersByAgentPresetName,
  type TScriptedPipelineAgents,
  useTemporaryDirectories,
  WRITE_REPORT
} from '@/test-fixtures'

import { createPipelineWorkflow } from './create-pipeline-workflow.js'
import type { TIssueSource, TPipelineWorkflowInput } from './pipeline-workflow.types.js'

const WORKFLOW_ID = 'pipeline-of-the-test'
const ISSUE: TGithubIssue = {
  number: 115,
  title: 'Parse a duration',
  body: 'Add the function parseDuration to the work folder.',
  url: 'https://github.com/metanart/ork/issues/115',
  labels: []
}
const ISSUE_CHOICE = '#115 Parse a duration'
const NOT_OFFERED_ISSUE_CHOICE = '#116 Format a duration'
const TASK_ID = 'issue-115'
const TASK_TEXT = [
  '# #115 Parse a duration',
  '',
  'Source: https://github.com/metanart/ork/issues/115',
  '',
  'Add the function parseDuration to the work folder.',
  ''
].join('\n')
const TASK_BRANCH = 'pipeline/issue-115'
const NOTES_TEXT = 'The notes of the work folder.'
const FIRST_FINDINGS_TEXT = 'The findings of the first round.'
const SECOND_FINDINGS_TEXT = 'The findings of the second round.'
const FIRST_DESIGN_TEXT = 'The design of the first round.'
const SECOND_DESIGN_TEXT = 'The design of the second round.'
const RUN_STARTED_AT = '2026-12-12T09:00:00.000Z'
const AGENT_STEP_DURATION = 1000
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
const READ_GIVEN_FINDINGS = createReadGivenDocumentAnswer('findings.md')
const READ_GIVEN_DESIGN = createReadGivenDocumentAnswer('design.md')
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
const DESIGN_REVIEW_CALL_COUNT = REVIEWER_ANSWERS_WITH_APPROVAL.length
const DEVELOPER_ROUND_CALL_COUNT = DEVELOPER_ANSWERS_WITH_REPORT.length

const DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION = {
  cycles: [
    {
      name: 'develop',
      round: {
        steps: {
          work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
          review: { agentPresetName: 'reviewer' }
        }
      }
    }
  ]
} as const satisfies TPipelinePresetDefinition

function defineDevelopAndReview(
  workStepChanges: Partial<TPipelineWorkStepPresetDefinition>
): TPipelinePresetDefinition {
  return {
    cycles: [
      {
        name: 'develop',
        round: {
          steps: {
            work: {
              agentPresetName: 'developer',
              resultDocumentKind: 'report',
              ...workStepChanges
            },
            review: { agentPresetName: 'reviewer' }
          }
        }
      }
    ]
  }
}

const HANDOVER_TEXT = 'The handover of the first session of the developer.'
const READ_GIVEN_HANDOVER = createReadGivenDocumentAnswer('handover.md')
const DEVELOPER_ANSWERS_WITH_HANDOVER: readonly TScriptedAnswer[] = [
  createWriteDocumentAnswer('handover', HANDOVER_TEXT),
  FINISH_HANDOVER,
  SAY_DONE
]

function readHandoverDescription(): string {
  const { agentPresetByName } = createScriptedPipelineAgents()
  const [cyclePreset] = buildPipelinePreset(
    DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
    agentPresetByName
  ).cycles
  const handoverGivenDocument = cyclePreset?.round.steps.work.givenDocuments.find(
    ({ source }) => source === 'handover'
  )
  if (handoverGivenDocument === undefined) {
    throw new Error('The work step of the test has no handover to give')
  }
  return handoverGivenDocument.description
}

function createArchitectAnswers(designText: string): readonly TScriptedAnswer[] {
  return [createWriteDocumentAnswer('design', designText), FINISH_DESIGN, SAY_DONE]
}

const DEFAULT_ANSWERS_BY_AGENT_PRESET_NAME: TScriptedAnswersByAgentPresetName = {
  architect: createArchitectAnswers(FIRST_DESIGN_TEXT),
  developer: DEVELOPER_ANSWERS_WITH_REPORT,
  reviewer: [...REVIEWER_ANSWERS_WITH_APPROVAL, ...REVIEWER_ANSWERS_WITH_APPROVAL]
}

function limitCycleRounds(
  pipelinePresetDefinition: TPipelinePresetDefinition,
  roundCount: number
): TPipelinePresetDefinition {
  return {
    ...pipelinePresetDefinition,
    cycles: pipelinePresetDefinition.cycles.map((cycleDefinition) => ({
      ...cycleDefinition,
      limits: { 'round-count': roundCount }
    }))
  }
}

function limitPipelineSteps(
  pipelinePresetDefinition: TPipelinePresetDefinition,
  stepCount: number,
  stopEffect: 'end-after-pipeline-step' | 'end-after-round' | 'end-after-cycle'
): TPipelinePresetDefinition {
  return {
    ...pipelinePresetDefinition,
    limits: { 'pipeline-step-count': stepCount },
    limitStopEffects: { 'pipeline-step-count': stopEffect }
  }
}

function limitPipelineTokens(
  pipelinePresetDefinition: TPipelinePresetDefinition,
  tokenCount: number,
  stopEffect: 'end-after-agent-step' | 'end-after-pipeline-step' | 'end-after-cycle'
): TPipelinePresetDefinition {
  return {
    ...pipelinePresetDefinition,
    limits: { 'token-count': tokenCount },
    limitStopEffects: { 'token-count': stopEffect }
  }
}

function limitPipelineDuration(
  pipelinePresetDefinition: TPipelinePresetDefinition,
  duration: number,
  stopEffect:
    'end-after-agent-step' | 'end-after-pipeline-step' | 'end-after-round' | 'end-after-cycle'
): TPipelinePresetDefinition {
  return {
    ...pipelinePresetDefinition,
    limits: { duration },
    limitStopEffects: { duration: stopEffect }
  }
}

const createTemporaryDirectory = useTemporaryDirectories()

function readOfferedIssue(): Promise<TGithubIssue> {
  return Promise.resolve(ISSUE)
}

const ISSUE_SOURCE: TIssueSource = { openIssues: [ISSUE], readIssue: readOfferedIssue }

type TWorkflowRunOptions = {
  readonly pipelinePresetDefinition?: TPipelinePresetDefinition
  readonly answersByAgentPresetName?: TScriptedAnswersByAgentPresetName
  readonly readIssue?: TIssueSource['readIssue']
  readonly hasWorkDirectory?: boolean
  readonly baseRef?: string
  readonly hasRepository?: boolean
  readonly agentStepDuration?: number
}

type TWorkflowRun = {
  readonly result: unknown
  readonly runId: string
  readonly tasksDirectory: string
  readonly workDirectory: string
  readonly repositoryDirectory: string
  readonly worktreesDirectory: string
  readonly scriptedAgents: TScriptedPipelineAgents
}

async function runWorkflow({
  pipelinePresetDefinition = DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
  answersByAgentPresetName = {},
  readIssue = readOfferedIssue,
  hasWorkDirectory = false,
  baseRef,
  hasRepository = baseRef !== undefined,
  agentStepDuration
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
  const scriptedAgents = createScriptedPipelineAgents(
    { ...DEFAULT_ANSWERS_BY_AGENT_PRESET_NAME, ...answersByAgentPresetName },
    agentStepDuration === undefined ? {} : { agentStepDuration }
  )
  const { agentByName, agentPresetByName } = scriptedAgents
  const workflow = createPipelineWorkflow({
    workflowId: WORKFLOW_ID,
    pipelinePreset: buildPipelinePreset(pipelinePresetDefinition, agentPresetByName),
    agentByName,
    agentPresetByName,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    tasksDirectory,
    issueSource: { ...ISSUE_SOURCE, readIssue },
    ...(hasRepository ? { worktreeSettings: { repositoryDirectory, worktreesDirectory } } : {})
  })
  const run = await workflow.createRun()
  const result: unknown = await run.start({
    inputData: {
      issue: ISSUE_CHOICE,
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
    scriptedAgents
  }
}

async function readSessionStartedRecords(tasksDirectory: string): Promise<unknown[]> {
  const journal = await readTaskJournal(describeTaskFolder({ tasksDirectory, taskId: TASK_ID }))
  return journal.filter((record) => record.type === 'session-started')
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

async function startWithRefusedInput(
  inputData: TPipelineWorkflowInput
): Promise<typeof NOTHING_STARTED> {
  const temporaryDirectory = await createTemporaryDirectory()
  const tasksDirectory = join(temporaryDirectory, 'tasks')
  const repositoryDirectory = join(temporaryDirectory, 'repository')
  await createGitRepository(repositoryDirectory)
  const scriptedAgents = createScriptedPipelineAgents(DEFAULT_ANSWERS_BY_AGENT_PRESET_NAME)
  const { agentByName, agentPresetByName } = scriptedAgents
  const workflow = createPipelineWorkflow({
    workflowId: WORKFLOW_ID,
    pipelinePreset: buildPipelinePreset(
      DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
      agentPresetByName
    ),
    agentByName,
    agentPresetByName,
    documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
    tasksDirectory,
    issueSource: ISSUE_SOURCE,
    worktreeSettings: {
      repositoryDirectory,
      worktreesDirectory: join(temporaryDirectory, 'worktrees')
    }
  })
  const run = await workflow.createRun()
  await run.start({ inputData }).catch(() => undefined)
  return {
    developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length,
    hasTasksDirectory: await isThere(tasksDirectory)
  }
}

describe('createPipelineWorkflow', () => {
  it('ends approved after one round when the review step approves the work', async () => {
    const { result, tasksDirectory } = await runWorkflow()

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        taskDirectory: join(tasksDirectory, TASK_ID),
        cycles: [
          {
            name: 'develop',
            rounds: [
              {
                outcome: 'approved',
                sessions: [
                  {
                    stepKind: 'work',
                    agentPresetName: 'developer',
                    sessionPath: 'sessions/001-developer'
                  },
                  {
                    stepKind: 'review',
                    agentPresetName: 'reviewer',
                    sessionPath: 'sessions/002-reviewer',
                    verdict: 'approved'
                  }
                ]
              }
            ]
          }
        ]
      }
    })
  })

  it('ends with a finish when the review step approves the work', async () => {
    const { result } = await runWorkflow()

    expect(result).toMatchObject({ status: 'success', result: { end: { type: 'finish' } } })
  })

  it('ends not finished with the work session alone when it finished no result and its step escalates at once', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: defineDevelopAndReview({
        stopHandlers: { 'after-incomplete-end': [] }
      }),
      answersByAgentPresetName: { developer: [SAY_DONE] }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        cycles: [{ rounds: [{ outcome: 'not-finished', sessions: [{ stepKind: 'work' }] }] }]
      }
    })
  })

  it('ends not finished when its same steps in a row stopped the work step after its result', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: defineDevelopAndReview({ stopHandlers: { 'after-stop': [] } }),
      answersByAgentPresetName: {
        developer: [WRITE_REPORT, FINISH_REPORT, READ_NOTES, READ_NOTES, READ_NOTES]
      },
      hasWorkDirectory: true
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        cycles: [
          {
            rounds: [
              {
                outcome: 'not-finished',
                sessions: [{ stepKind: 'work', endReason: 'repeated-agent-step-limit' }]
              }
            ]
          }
        ]
      }
    })
  })

  it('gives the work folder of its input to the work step', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: { developer: [READ_NOTES, SAY_DONE] },
      hasWorkDirectory: true
    })

    expect(JSON.stringify(scriptedAgents.scriptedModelByName.developer.prompts[1])).toContain(
      NOTES_TEXT
    )
  })

  it('gives the work folder of its input to the review step', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: { reviewer: [READ_NOTES, SAY_DONE] },
      hasWorkDirectory: true
    })

    expect(JSON.stringify(scriptedAgents.scriptedModelByName.reviewer.prompts[1])).toContain(
      NOTES_TEXT
    )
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

    expect(await readSessionStartedRecords(tasksDirectory)).toMatchObject([
      { runId, workflowId: WORKFLOW_ID, agentId: 'developer', role: 'developer' },
      { runId, workflowId: WORKFLOW_ID, agentId: 'reviewer', role: 'reviewer' }
    ])
  })

  it('reads the chosen issue from GitHub when the run starts', async () => {
    const readIssue = vi.fn(readOfferedIssue)

    await runWorkflow({ readIssue })

    expect(readIssue.mock.calls).toEqual([[115]])
  })

  it('writes the chosen issue into the file of the task', async () => {
    const { tasksDirectory } = await runWorkflow()

    expect(await readFile(join(tasksDirectory, TASK_ID, 'task', 'task.md'), 'utf8')).toBe(TASK_TEXT)
  })

  it('writes the issue as GitHub has it when the run starts, not as its input offered it', async () => {
    const editedBody = 'Add the function parseDuration that also reads days.'

    const { tasksDirectory } = await runWorkflow({
      readIssue: () => Promise.resolve({ ...ISSUE, body: editedBody })
    })

    expect(await readFile(join(tasksDirectory, TASK_ID, 'task', 'task.md'), 'utf8')).toContain(
      editedBody
    )
  })

  it('fails when GitHub cannot give the chosen issue', async () => {
    const { result } = await runWorkflow({
      readIssue: () =>
        Promise.reject(
          new GithubIssueError('ISSUE_NOT_FOUND', 'The issue is gone', { issueNumber: 115 })
        )
    })

    expect(result).toMatchObject({ status: 'failed', error: { code: 'ISSUE_NOT_FOUND' } })
  })

  it('starts no agent when GitHub cannot give the chosen issue', async () => {
    const { scriptedAgents } = await runWorkflow({
      readIssue: () =>
        Promise.reject(
          new GithubIssueError('ISSUE_NOT_FOUND', 'The issue is gone', { issueNumber: 115 })
        )
    })

    expect(scriptedAgents.scriptedModelByName.developer.prompts).toHaveLength(0)
  })

  it('starts nothing for an issue that its input does not offer', async () => {
    expect(await startWithRefusedInput({ issue: NOT_OFFERED_ISSUE_CHOICE })).toEqual(
      NOTHING_STARTED
    )
  })

  it('starts nothing for a work folder that is not an absolute path', async () => {
    expect(await startWithRefusedInput({ issue: ISSUE_CHOICE, workDirectory: 'work' })).toEqual(
      NOTHING_STARTED
    )
  })

  it('starts nothing for a work folder without a path', async () => {
    expect(await startWithRefusedInput({ issue: ISSUE_CHOICE, workDirectory: '' })).toEqual(
      NOTHING_STARTED
    )
  })

  it('refuses a pipeline preset that switches on a limit that the executor does not enforce', () => {
    const { agentByName, agentPresetByName } = createScriptedPipelineAgents()
    const pipelinePreset = buildPipelinePreset(
      { ...DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION, limits: { cost: 5_000_000 } },
      agentPresetByName
    )

    expect(() =>
      createPipelineWorkflow({
        workflowId: WORKFLOW_ID,
        pipelinePreset,
        agentByName,
        agentPresetByName,
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
        tasksDirectory: 'tasks',
        issueSource: ISSUE_SOURCE
      })
    ).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_LIMIT_NOT_ENFORCED',
        details: { scope: 'pipeline', limit: 'cost', stopEffect: 'end-after-agent-step' }
      })
    )
  })

  it.each(['open-task', 'conclude'])(
    'refuses a cycle named %s like a step of the workflow',
    (cycleName) => {
      const { agentByName, agentPresetByName } = createScriptedPipelineAgents()
      const [developCycleDefinition] = DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION.cycles
      const pipelinePreset = buildPipelinePreset(
        { cycles: [{ ...developCycleDefinition, name: cycleName }] },
        agentPresetByName
      )

      expect(() =>
        createPipelineWorkflow({
          workflowId: WORKFLOW_ID,
          pipelinePreset,
          agentByName,
          agentPresetByName,
          documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
          tasksDirectory: 'tasks',
          issueSource: ISSUE_SOURCE
        })
      ).toThrow(expect.objectContaining({ code: 'WORKFLOW_STEP_ID_TAKEN', details: { cycleName } }))
    }
  )
})

describe('createPipelineWorkflow with a base ref', () => {
  it('runs the work step in a worktree of the base ref', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: { developer: [READ_NOTES, SAY_DONE] },
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(scriptedAgents.scriptedModelByName.developer.prompts[1])).toContain(
      GIT_REPOSITORY_NOTES_TEXT
    )
  })

  it('runs the review step in the worktree of the task', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: { reviewer: [READ_NOTES, SAY_DONE] },
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(scriptedAgents.scriptedModelByName.reviewer.prompts[1])).toContain(
      GIT_REPOSITORY_NOTES_TEXT
    )
  })

  it('runs the work step of a later cycle in the worktree of the task', async () => {
    const { scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      answersByAgentPresetName: { developer: [READ_NOTES, ...DEVELOPER_ANSWERS_WITH_REPORT] },
      baseRef: GIT_REPOSITORY_BRANCH
    })

    expect(JSON.stringify(scriptedAgents.scriptedModelByName.developer.prompts[1])).toContain(
      GIT_REPOSITORY_NOTES_TEXT
    )
  })

  it('keeps the files of the work step in the worktree and out of the checkout of the repository', async () => {
    const { repositoryDirectory, worktreesDirectory } = await runWorkflow({
      answersByAgentPresetName: { developer: [WRITE_DRAFT, ...DEVELOPER_ANSWERS_WITH_REPORT] },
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
    const { scriptedAgents } = await runWorkflow({ baseRef: 'no-such-ref' })

    expect(scriptedAgents.scriptedModelByName.developer.prompts).toHaveLength(0)
  })

  it('fails for a base ref together with a work folder', async () => {
    const { result } = await runWorkflow({
      baseRef: GIT_REPOSITORY_BRANCH,
      hasWorkDirectory: true
    })

    expect(result).toMatchObject({
      status: 'failed',
      error: { code: 'PIPELINE_WORK_FOLDER_CONFLICT' }
    })
  })

  it('fails for a base ref when it was given no repository', async () => {
    const { result } = await runWorkflow({
      baseRef: GIT_REPOSITORY_BRANCH,
      hasRepository: false
    })

    expect(result).toMatchObject({
      status: 'failed',
      error: { code: 'PIPELINE_REPOSITORY_MISSING' }
    })
  })

  it('starts nothing for a base ref without a name', async () => {
    expect(await startWithRefusedInput({ issue: ISSUE_CHOICE, baseRef: '' })).toEqual(
      NOTHING_STARTED
    )
  })
})

describe('createPipelineWorkflow with several rounds', () => {
  it('runs another round after the review step required changes', async () => {
    const { result } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
        reviewer: [...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED, ...REVIEWER_ANSWERS_WITH_APPROVAL]
      }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        cycles: [
          {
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
        ]
      }
    })
  })

  it('gives the findings of a round to the work step of the next round', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, READ_GIVEN_FINDINGS, SAY_DONE],
        reviewer: FIRST_REVIEWER_ANSWERS
      }
    })

    expect(
      JSON.stringify(
        scriptedAgents.scriptedModelByName.developer.prompts[DEVELOPER_ROUND_CALL_COUNT + 1]
      )
    ).toContain(FIRST_FINDINGS_TEXT)
  })

  it('gives the findings of a round to the review step of the next round', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
        reviewer: [...FIRST_REVIEWER_ANSWERS, READ_GIVEN_FINDINGS, SAY_DONE]
      }
    })

    expect(
      JSON.stringify(
        scriptedAgents.scriptedModelByName.reviewer.prompts[FIRST_REVIEWER_ANSWERS.length + 1]
      )
    ).toContain(FIRST_FINDINGS_TEXT)
  })

  it('gives the findings of the latest round to the work step', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          READ_GIVEN_FINDINGS,
          SAY_DONE
        ],
        reviewer: [...FIRST_REVIEWER_ANSWERS, ...SECOND_REVIEWER_ANSWERS]
      }
    })

    const promptText = JSON.stringify(
      scriptedAgents.scriptedModelByName.developer.prompts[2 * DEVELOPER_ROUND_CALL_COUNT + 1]
    )
    expect(promptText).toContain(SECOND_FINDINGS_TEXT)
    expect(promptText).not.toContain(FIRST_FINDINGS_TEXT)
  })

  it('gives the findings of the latest round to the review step', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          ...DEVELOPER_ANSWERS_WITH_REPORT
        ],
        reviewer: [
          ...FIRST_REVIEWER_ANSWERS,
          ...SECOND_REVIEWER_ANSWERS,
          READ_GIVEN_FINDINGS,
          SAY_DONE
        ]
      }
    })

    const promptText = JSON.stringify(
      scriptedAgents.scriptedModelByName.reviewer.prompts[
        FIRST_REVIEWER_ANSWERS.length + SECOND_REVIEWER_ANSWERS.length + 1
      ]
    )
    expect(promptText).toContain(SECOND_FINDINGS_TEXT)
    expect(promptText).not.toContain(FIRST_FINDINGS_TEXT)
  })

  it('runs the work step of the next round in the work folder of its input', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, READ_NOTES, SAY_DONE],
        reviewer: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED
      },
      hasWorkDirectory: true
    })

    expect(
      JSON.stringify(
        scriptedAgents.scriptedModelByName.developer.prompts[DEVELOPER_ROUND_CALL_COUNT + 1]
      )
    ).toContain(NOTES_TEXT)
  })

  it('ends with changes required at the round limit of its cycle', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitCycleRounds(DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION, 2),
      answersByAgentPresetName: {
        developer: [
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          ...DEVELOPER_ANSWERS_WITH_REPORT
        ],
        reviewer: [
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED
        ]
      }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'changes-required',
        cycles: [{ rounds: [{ outcome: 'changes-required' }, { outcome: 'changes-required' }] }]
      }
    })
  })

  it('names the round count of its cycle as the stop that ended it', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitCycleRounds(DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION, 2),
      answersByAgentPresetName: {
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
        reviewer: [
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED
        ]
      }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        end: { type: 'stop', scope: 'cycle', cycleName: 'develop', limit: 'round-count' }
      }
    })
  })

  it('starts no round beyond the round limit of its cycle', async () => {
    const { scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitCycleRounds(DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION, 2),
      answersByAgentPresetName: {
        developer: [
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          ...DEVELOPER_ANSWERS_WITH_REPORT
        ],
        reviewer: [
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED
        ]
      }
    })

    expect(scriptedAgents.scriptedModelByName.developer.prompts).toHaveLength(
      2 * DEVELOPER_ROUND_CALL_COUNT
    )
  })

  it('ends not finished when a later round is not finished', async () => {
    const { result } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, SAY_DONE],
        reviewer: [...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED, ...REVIEWER_ANSWERS_WITH_APPROVAL]
      }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        cycles: [
          {
            rounds: [
              { outcome: 'changes-required' },
              {
                outcome: 'not-finished',
                sessions: [{ stepKind: 'work' }, { stepKind: 'work' }, { stepKind: 'work' }]
              }
            ]
          }
        ]
      }
    })
  })

  it('starts no round after a round that was not finished', async () => {
    const { scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: defineDevelopAndReview({
        stopHandlers: { 'after-incomplete-end': [] }
      }),
      answersByAgentPresetName: { developer: [SAY_DONE, ...DEVELOPER_ANSWERS_WITH_REPORT] }
    })

    expect(scriptedAgents.scriptedModelByName.developer.prompts).toHaveLength(1)
  })

  it('records the sessions of all rounds under the id of its run', async () => {
    const { runId, tasksDirectory } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
        reviewer: [...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED, ...REVIEWER_ANSWERS_WITH_APPROVAL]
      }
    })

    expect(await readSessionStartedRecords(tasksDirectory)).toMatchObject([
      { runId, number: 1, agentId: 'developer' },
      { runId, number: 2, agentId: 'reviewer' },
      { runId, number: 3, agentId: 'developer' },
      { runId, number: 4, agentId: 'reviewer' }
    ])
  })
})

describe('createPipelineWorkflow with several cycles', () => {
  it('runs the next cycle after the review step approved the last round of the cycle before it', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        cycles: [
          {
            name: 'design',
            rounds: [
              {
                outcome: 'approved',
                sessions: [
                  { agentPresetName: 'architect', sessionPath: 'sessions/001-architect' },
                  { agentPresetName: 'reviewer', sessionPath: 'sessions/002-reviewer' }
                ]
              }
            ]
          },
          {
            name: 'develop',
            rounds: [
              {
                outcome: 'approved',
                sessions: [
                  { agentPresetName: 'developer', sessionPath: 'sessions/003-developer' },
                  { agentPresetName: 'reviewer', sessionPath: 'sessions/004-reviewer' }
                ]
              }
            ]
          }
        ]
      }
    })
  })

  it('gives the result of the cycle before it to the work step of a later cycle', async () => {
    const { scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      answersByAgentPresetName: {
        developer: [READ_GIVEN_DESIGN, ...DEVELOPER_ANSWERS_WITH_REPORT]
      }
    })

    expect(JSON.stringify(scriptedAgents.scriptedModelByName.developer.prompts[1])).toContain(
      FIRST_DESIGN_TEXT
    )
  })

  it('gives the result of the cycle before it to the review step of a later cycle', async () => {
    const { scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      answersByAgentPresetName: {
        reviewer: [
          ...REVIEWER_ANSWERS_WITH_APPROVAL,
          READ_GIVEN_DESIGN,
          ...REVIEWER_ANSWERS_WITH_APPROVAL
        ]
      }
    })

    expect(
      JSON.stringify(
        scriptedAgents.scriptedModelByName.reviewer.prompts[DESIGN_REVIEW_CALL_COUNT + 1]
      )
    ).toContain(FIRST_DESIGN_TEXT)
  })

  it('gives the result of the cycle before it to the work step of a repeated round', async () => {
    const { scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      answersByAgentPresetName: {
        developer: [
          ...DEVELOPER_ANSWERS_WITH_REPORT,
          READ_GIVEN_DESIGN,
          ...DEVELOPER_ANSWERS_WITH_REPORT
        ],
        reviewer: [
          ...REVIEWER_ANSWERS_WITH_APPROVAL,
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_APPROVAL
        ]
      }
    })

    expect(
      JSON.stringify(
        scriptedAgents.scriptedModelByName.developer.prompts[DEVELOPER_ROUND_CALL_COUNT + 1]
      )
    ).toContain(FIRST_DESIGN_TEXT)
  })

  it('records the sessions of all cycles with its id in the journal of the task', async () => {
    const { runId, tasksDirectory } = await runWorkflow({
      pipelinePresetDefinition: DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION
    })

    expect(await readSessionStartedRecords(tasksDirectory)).toMatchObject([
      { runId, workflowId: WORKFLOW_ID, agentId: 'architect' },
      { runId, workflowId: WORKFLOW_ID, agentId: 'reviewer' },
      { runId, workflowId: WORKFLOW_ID, agentId: 'developer' },
      { runId, workflowId: WORKFLOW_ID, agentId: 'reviewer' }
    ])
  })

  it('limits the rounds of each cycle on its own', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitCycleRounds(DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION, 2),
      answersByAgentPresetName: {
        architect: [
          ...createArchitectAnswers(FIRST_DESIGN_TEXT),
          ...createArchitectAnswers(SECOND_DESIGN_TEXT)
        ],
        developer: [...DEVELOPER_ANSWERS_WITH_REPORT, ...DEVELOPER_ANSWERS_WITH_REPORT],
        reviewer: [
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_APPROVAL,
          ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED,
          ...REVIEWER_ANSWERS_WITH_APPROVAL
        ]
      }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        cycles: [
          { name: 'design', rounds: [{ outcome: 'changes-required' }, { outcome: 'approved' }] },
          { name: 'develop', rounds: [{ outcome: 'changes-required' }, { outcome: 'approved' }] }
        ]
      }
    })
  })

  it('ends with the outcome of a cycle that was not approved and without the cycles after it', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitCycleRounds(DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION, 1),
      answersByAgentPresetName: { reviewer: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'changes-required',
        cycles: [{ name: 'design', rounds: [{ outcome: 'changes-required' }] }]
      }
    })
  })

  it('names the cycle that was not approved in the stop that ended it', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitCycleRounds(DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION, 1),
      answersByAgentPresetName: { reviewer: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        end: { type: 'stop', scope: 'cycle', cycleName: 'design', limit: 'round-count' }
      }
    })
  })

  it('ends not finished without the cycles after a cycle that was not finished', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      answersByAgentPresetName: { architect: [SAY_DONE] }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        cycles: [{ name: 'design', rounds: [{ outcome: 'not-finished' }] }]
      }
    })
  })

  it('starts no work step of a later cycle after a cycle that was not approved', async () => {
    const { scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitCycleRounds(DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION, 1),
      answersByAgentPresetName: { reviewer: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED }
    })

    expect(scriptedAgents.scriptedModelByName.developer.prompts).toHaveLength(0)
  })
})

describe('createPipelineWorkflow with a token count of the pipeline', () => {
  it('stops before the step that would start after its sessions spent the token count', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineTokens(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        1,
        'end-after-pipeline-step'
      )
    })

    expect({
      result,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'token-count' },
          cycles: [
            {
              name: 'design',
              rounds: [{ outcome: 'not-finished', sessions: [{ agentPresetName: 'architect' }] }]
            }
          ]
        }
      },
      reviewerCallCount: 0
    })
  })

  it('lets the cycle in which its sessions spent the token count finish and starts no cycle after it', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineTokens(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        1,
        'end-after-cycle'
      )
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'token-count' },
          cycles: [{ name: 'design', rounds: [{ outcome: 'approved' }] }]
        }
      },
      developerCallCount: 0
    })
  })
})

describe('createPipelineWorkflow with a token count of the pipeline that ends a running session', () => {
  it('ends the work session after the agent step at which the run spent its token count', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineTokens(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        34,
        'end-after-agent-step'
      )
    })

    expect({
      result,
      architectCallCount: scriptedAgents.scriptedModelByName.architect.prompts.length,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'token-count' },
          cycles: [
            {
              name: 'design',
              rounds: [
                {
                  outcome: 'not-finished',
                  sessions: [{ agentPresetName: 'architect', endReason: 'token-allowance' }]
                }
              ]
            }
          ]
        }
      },
      architectCallCount: 2,
      reviewerCallCount: 0
    })
  })

  it('gives the review session what the work session of its round left of the token count', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineTokens(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        85,
        'end-after-agent-step'
      )
    })

    expect({
      result,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'token-count' },
          cycles: [
            {
              name: 'design',
              rounds: [
                {
                  outcome: 'not-finished',
                  sessions: [
                    { agentPresetName: 'architect', endReason: 'agent-ended' },
                    { agentPresetName: 'reviewer', endReason: 'token-allowance' }
                  ]
                }
              ]
            }
          ]
        }
      },
      reviewerCallCount: 2
    })
  })

  it('gives the work session of a later cycle what the cycles before it left of the token count', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineTokens(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        136,
        'end-after-agent-step'
      )
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'token-count' },
          cycles: [
            { name: 'design', rounds: [{ outcome: 'approved' }] },
            {
              name: 'develop',
              rounds: [
                {
                  outcome: 'not-finished',
                  sessions: [{ agentPresetName: 'developer', endReason: 'token-allowance' }]
                }
              ]
            }
          ]
        }
      },
      developerCallCount: 1
    })
  })
})

describe('createPipelineWorkflow with a duration of the pipeline', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(RUN_STARTED_AT)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('stops before the step that would start after the run reached its duration', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineDuration(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        3 * AGENT_STEP_DURATION,
        'end-after-pipeline-step'
      ),
      agentStepDuration: AGENT_STEP_DURATION
    })

    expect({
      result,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'duration' },
          cycles: [
            {
              name: 'design',
              rounds: [{ outcome: 'not-finished', sessions: [{ agentPresetName: 'architect' }] }]
            }
          ]
        }
      },
      reviewerCallCount: 0
    })
  })

  it('starts the next step while the time from the start of the run is shorter than its duration', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineDuration(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        3 * AGENT_STEP_DURATION + 1,
        'end-after-pipeline-step'
      ),
      agentStepDuration: AGENT_STEP_DURATION
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'duration' },
          cycles: [{ name: 'design', rounds: [{ outcome: 'approved' }] }]
        }
      },
      developerCallCount: 0
    })
  })

  it('lets the round in which the run reached its duration finish and starts no round after it', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineDuration(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        10 * AGENT_STEP_DURATION,
        'end-after-round'
      ),
      answersByAgentPresetName: {
        reviewer: [...REVIEWER_ANSWERS_WITH_APPROVAL, ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED]
      },
      agentStepDuration: AGENT_STEP_DURATION
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'duration' },
          cycles: [
            { name: 'design', rounds: [{ outcome: 'approved' }] },
            {
              name: 'develop',
              rounds: [
                {
                  outcome: 'changes-required',
                  sessions: [{ agentPresetName: 'developer' }, { agentPresetName: 'reviewer' }]
                }
              ]
            }
          ]
        }
      },
      developerCallCount: DEVELOPER_ROUND_CALL_COUNT
    })
  })

  it('lets the cycle in which the run reached its duration finish and starts no cycle after it', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineDuration(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        AGENT_STEP_DURATION,
        'end-after-cycle'
      ),
      agentStepDuration: AGENT_STEP_DURATION
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'duration' },
          cycles: [{ name: 'design', rounds: [{ outcome: 'approved' }] }]
        }
      },
      developerCallCount: 0
    })
  })
})

describe('createPipelineWorkflow with a duration of the pipeline that ends a running session', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(RUN_STARTED_AT)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('ends the work session after the agent step that ends when the run reaches its duration', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineDuration(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        2 * AGENT_STEP_DURATION,
        'end-after-agent-step'
      ),
      agentStepDuration: AGENT_STEP_DURATION
    })

    expect({
      result,
      architectCallCount: scriptedAgents.scriptedModelByName.architect.prompts.length,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'duration' },
          cycles: [
            {
              name: 'design',
              rounds: [
                {
                  outcome: 'not-finished',
                  sessions: [{ agentPresetName: 'architect', endReason: 'deadline' }]
                }
              ]
            }
          ]
        }
      },
      architectCallCount: 2,
      reviewerCallCount: 0
    })
  })

  it('ends the review session after the agent step that ends when the run reaches its duration', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineDuration(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        5 * AGENT_STEP_DURATION,
        'end-after-agent-step'
      ),
      agentStepDuration: AGENT_STEP_DURATION
    })

    expect({
      result,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'duration' },
          cycles: [
            {
              name: 'design',
              rounds: [
                {
                  outcome: 'not-finished',
                  sessions: [
                    { agentPresetName: 'architect', endReason: 'agent-ended' },
                    { agentPresetName: 'reviewer', endReason: 'deadline' }
                  ]
                }
              ]
            }
          ]
        }
      },
      reviewerCallCount: 2
    })
  })

  it('ends the work session of a later cycle after the agent step that ends when the run reaches its duration', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineDuration(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        8 * AGENT_STEP_DURATION,
        'end-after-agent-step'
      ),
      agentStepDuration: AGENT_STEP_DURATION
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'duration' },
          cycles: [
            { name: 'design', rounds: [{ outcome: 'approved' }] },
            {
              name: 'develop',
              rounds: [
                {
                  outcome: 'not-finished',
                  sessions: [{ agentPresetName: 'developer', endReason: 'deadline' }]
                }
              ]
            }
          ]
        }
      },
      developerCallCount: 1
    })
  })
})

describe('createPipelineWorkflow with a step count of the pipeline', () => {
  it('stops before the step that would pass the step count', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineSteps(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        3,
        'end-after-pipeline-step'
      )
    })

    expect({
      result,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'pipeline-step-count' },
          cycles: [
            { name: 'design', rounds: [{ outcome: 'approved' }] },
            {
              name: 'develop',
              rounds: [{ outcome: 'not-finished', sessions: [{ agentPresetName: 'developer' }] }]
            }
          ]
        }
      },
      reviewerCallCount: DESIGN_REVIEW_CALL_COUNT
    })
  })

  it('lets the round in which the step count was reached finish and starts no round after it', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineSteps(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        3,
        'end-after-round'
      ),
      answersByAgentPresetName: {
        reviewer: [...REVIEWER_ANSWERS_WITH_APPROVAL, ...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED]
      }
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'pipeline-step-count' },
          cycles: [
            { name: 'design', rounds: [{ outcome: 'approved' }] },
            {
              name: 'develop',
              rounds: [
                {
                  outcome: 'changes-required',
                  sessions: [{ agentPresetName: 'developer' }, { agentPresetName: 'reviewer' }]
                }
              ]
            }
          ]
        }
      },
      developerCallCount: DEVELOPER_ROUND_CALL_COUNT
    })
  })

  it('lets the cycle in which the step count was reached finish and starts no cycle after it', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineSteps(
        DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
        1,
        'end-after-cycle'
      ),
      answersByAgentPresetName: {
        architect: [
          ...createArchitectAnswers(FIRST_DESIGN_TEXT),
          ...createArchitectAnswers(SECOND_DESIGN_TEXT)
        ],
        reviewer: [...REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED, ...REVIEWER_ANSWERS_WITH_APPROVAL]
      }
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'pipeline-step-count' },
          cycles: [
            {
              name: 'design',
              rounds: [{ outcome: 'changes-required' }, { outcome: 'approved' }]
            }
          ]
        }
      },
      developerCallCount: 0
    })
  })

  it('names the round count of a cycle that was not approved as its stop though it reached the step count as well', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineSteps(
        limitCycleRounds(DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION, 1),
        1,
        'end-after-cycle'
      ),
      answersByAgentPresetName: { reviewer: REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        end: { type: 'stop', scope: 'cycle', cycleName: 'design', limit: 'round-count' }
      }
    })
  })

  it('ends with a finish when the run needs no step after the one that reached the step count', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineSteps(
        DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
        2,
        'end-after-pipeline-step'
      )
    })

    expect(result).toMatchObject({
      status: 'success',
      result: { outcome: 'approved', end: { type: 'finish' } }
    })
  })
})

describe('createPipelineWorkflow with stop handlers of a step', () => {
  it('starts a next session of the work step after a session of it ended without its result', async () => {
    const { result } = await runWorkflow({
      answersByAgentPresetName: { developer: [SAY_DONE, ...DEVELOPER_ANSWERS_WITH_REPORT] }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        end: { type: 'finish' },
        cycles: [
          {
            rounds: [
              {
                outcome: 'approved',
                sessions: [
                  { stepKind: 'work', endReason: 'agent-ended', finishedDocuments: [] },
                  { stepKind: 'work', endReason: 'agent-ended' },
                  { stepKind: 'review' }
                ]
              }
            ]
          }
        ]
      }
    })
  })

  it('gives the next session of the work step the handover that the ended session finished', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [
          ...DEVELOPER_ANSWERS_WITH_HANDOVER,
          READ_GIVEN_HANDOVER,
          ...DEVELOPER_ANSWERS_WITH_REPORT
        ]
      }
    })

    expect(
      JSON.stringify(
        scriptedAgents.scriptedModelByName.developer.prompts[
          DEVELOPER_ANSWERS_WITH_HANDOVER.length + 1
        ]
      )
    ).toContain(HANDOVER_TEXT)
  })

  it('gives the next session no handover when the ended session finished none', async () => {
    const { scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: { developer: [SAY_DONE, ...DEVELOPER_ANSWERS_WITH_REPORT] }
    })
    const developerPrompts = scriptedAgents.scriptedModelByName.developer.prompts

    expect(JSON.stringify(developerPrompts[1])).not.toContain(readHandoverDescription())
  })

  it('starts a next session of the work step after a limit of its session stopped it', async () => {
    const { result } = await runWorkflow({
      answersByAgentPresetName: {
        developer: [READ_NOTES, READ_NOTES, READ_NOTES, SAY_DONE, ...DEVELOPER_ANSWERS_WITH_REPORT]
      },
      hasWorkDirectory: true
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        cycles: [
          {
            rounds: [
              {
                sessions: [
                  { stepKind: 'work', endReason: 'repeated-agent-step-limit' },
                  { stepKind: 'work', endReason: 'agent-ended' },
                  { stepKind: 'review' }
                ]
              }
            ]
          }
        ]
      }
    })
  })

  it('starts a next session of the review step after a session of it ended without a verdict', async () => {
    const { result } = await runWorkflow({
      answersByAgentPresetName: { reviewer: [SAY_DONE, ...REVIEWER_ANSWERS_WITH_APPROVAL] }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'approved',
        cycles: [
          {
            rounds: [
              {
                sessions: [
                  { stepKind: 'work' },
                  { stepKind: 'review', verdict: null },
                  { stepKind: 'review', verdict: 'approved' }
                ]
              }
            ]
          }
        ]
      }
    })
  })

  it('ends the run with the end of the last session after two next sessions of the step', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      answersByAgentPresetName: { developer: [] }
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          outcome: 'not-finished',
          end: {
            type: 'incomplete-end',
            scope: 'agent-session',
            cycleName: 'develop',
            stepKind: 'work'
          },
          cycles: [
            {
              rounds: [
                {
                  outcome: 'not-finished',
                  sessions: [{ stepKind: 'work' }, { stepKind: 'work' }, { stepKind: 'work' }]
                }
              ]
            }
          ]
        }
      },
      developerCallCount: 3
    })
  })

  it('retries the step as often as the retry of its handlers allows', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: defineDevelopAndReview({
        stopHandlers: {
          'after-incomplete-end': [
            { handler: 'retry', runCondition: 'repeats-remain', maximumRepeatCount: 1 }
          ]
        }
      }),
      answersByAgentPresetName: { developer: [] }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        end: { type: 'incomplete-end', scope: 'agent-session' },
        cycles: [{ rounds: [{ sessions: [{ stepKind: 'work' }, { stepKind: 'work' }] }] }]
      }
    })
  })

  it('ends the run when the step reaches its session count before a next session', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: defineDevelopAndReview({ limits: { 'agent-session-count': 2 } }),
      answersByAgentPresetName: { developer: [] }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: {
        outcome: 'not-finished',
        end: {
          type: 'stop',
          scope: 'pipeline-step',
          cycleName: 'develop',
          stepKind: 'work',
          limit: 'agent-session-count'
        },
        cycles: [{ rounds: [{ sessions: [{ stepKind: 'work' }, { stepKind: 'work' }] }] }]
      }
    })
  })

  it('refuses a pipeline preset with a stop handler that the executor does not run', () => {
    const { agentByName, agentPresetByName } = createScriptedPipelineAgents()
    const pipelinePreset = buildPipelinePreset(
      {
        ...DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
        stopHandlers: {
          'after-stop': [{ handler: 'retry', runCondition: 'always', maximumRepeatCount: 1 }]
        }
      },
      agentPresetByName
    )

    expect(() =>
      createPipelineWorkflow({
        workflowId: WORKFLOW_ID,
        pipelinePreset,
        agentByName,
        agentPresetByName,
        documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
        tasksDirectory: 'tasks',
        issueSource: ISSUE_SOURCE
      })
    ).toThrow(
      expect.objectContaining({
        code: 'PIPELINE_STOP_HANDLER_NOT_SUPPORTED',
        details: { scope: 'pipeline', trigger: 'after-stop', handler: 'retry' }
      })
    )
  })
})

describe('createPipelineWorkflow with a session count of the pipeline', () => {
  it('starts no session after the session count of the pipeline', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: {
        ...DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
        limits: { 'agent-session-count': 2 }
      },
      answersByAgentPresetName: { developer: [] }
    })

    expect({
      result,
      developerCallCount: scriptedAgents.scriptedModelByName.developer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'agent-session-count' },
          cycles: [{ rounds: [{ sessions: [{ stepKind: 'work' }, { stepKind: 'work' }] }] }]
        }
      },
      developerCallCount: 2
    })
  })

  it('lets the step in which the session count was reached finish and starts no step after it', async () => {
    const { result, scriptedAgents } = await runWorkflow({
      pipelinePresetDefinition: {
        ...DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
        limits: { 'agent-session-count': 1 },
        limitStopEffects: { 'agent-session-count': 'end-after-pipeline-step' }
      },
      answersByAgentPresetName: { developer: [SAY_DONE, ...DEVELOPER_ANSWERS_WITH_REPORT] }
    })

    expect({
      result,
      reviewerCallCount: scriptedAgents.scriptedModelByName.reviewer.prompts.length
    }).toMatchObject({
      result: {
        status: 'success',
        result: {
          end: { type: 'stop', scope: 'pipeline', limit: 'agent-session-count' },
          cycles: [{ rounds: [{ sessions: [{ stepKind: 'work' }, { stepKind: 'work' }] }] }]
        }
      },
      reviewerCallCount: 0
    })
  })

  it('counts the steps of the run and not their sessions toward the step count', async () => {
    const { result } = await runWorkflow({
      pipelinePresetDefinition: limitPipelineSteps(
        DEVELOP_AND_REVIEW_PIPELINE_PRESET_DEFINITION,
        2,
        'end-after-pipeline-step'
      ),
      answersByAgentPresetName: { developer: [SAY_DONE, ...DEVELOPER_ANSWERS_WITH_REPORT] }
    })

    expect(result).toMatchObject({
      status: 'success',
      result: { outcome: 'approved', end: { type: 'finish' } }
    })
  })
})
