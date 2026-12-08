import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { Agent } from '@mastra/core/agent'
import { createStep, createWorkflow } from '@mastra/core/workflows'

import { checkContractFile, CONTRACT_FILES, type TContractKind } from '@/contracts'
import { readProjectRules, selectProjectRules, setProjectRules, type TProjectRule } from '@/rules'
import { AGENT_SPECIALTIES } from '@/shared'
import {
  finishTaskSession,
  openTaskFolder,
  readTaskJournal,
  startTaskSession,
  type TSessionUsage,
  type TTaskFolder,
  type TTaskSession
} from '@/tasks'
import { createSessionRequestContext } from '@/workspaces'

import { DevelopAndReviewError } from './develop-and-review-error.js'

const WORKFLOW_ID = 'develop-and-review'

const specialtySchema = z.enum(AGENT_SPECIALTIES)

type TSpecialty = z.infer<typeof specialtySchema>

export interface IDevelopAndReviewWorkflowOptions {
  readonly developerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly reviewerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly tasksDirectory: string
  readonly maxReviewRounds: number
  readonly maxDeveloperSessions: number
  readonly maxTaskSessions: number
  readonly rulesDirectory?: string
}

const taskSchema = z.object({
  taskId: z.string(),
  task: z.string(),
  specialty: specialtySchema,
  targetPaths: z.array(z.string().min(1)).min(1)
})

const developmentSchema = z.object({ status: z.enum(['done', 'handover']) })

const reviewSchema = z.object({ verdict: z.enum(['approve', 'request-changes']) })

const pendingRoundSchema = taskSchema.extend({
  round: z.number(),
  reviewPath: z.string().optional()
})

const reviewedRoundSchema = z.object({
  taskId: z.string(),
  task: z.string(),
  taskDirectory: z.string(),
  specialty: specialtySchema,
  targetPaths: taskSchema.shape.targetPaths,
  round: z.number(),
  developerSessionCount: z.number(),
  verdict: reviewSchema.shape.verdict,
  reviewPath: z.string()
})

const workflowOutputSchema = reviewedRoundSchema.omit({ task: true, targetPaths: true })

type TReviewedRound = z.infer<typeof reviewedRoundSchema>

const TASK_PATH = '/task/task.md'

function formatSessionsPath(taskRelativePath: string): string {
  return `/${taskRelativePath}`
}

function formatDeveloperPrompt(reviewPath: string | undefined, handoverPath: string | undefined) {
  const lines = [`The task is in ${TASK_PATH}.`]
  if (reviewPath) {
    lines.push(
      `The reviewer requested changes in ${formatSessionsPath(reviewPath)}. Resolve every finding of that review.`
    )
  }
  if (handoverPath) {
    lines.push(
      `An earlier session of this task stopped close to its limit and left a handover in ${formatSessionsPath(handoverPath)}. Read it first and continue from where that session stopped.`
    )
  }
  lines.push(
    `When the task is done, write the report to /session/${CONTRACT_FILES.report.fileName}.`,
    `When a reminder says the session is close to its limit, write the handover to /session/${CONTRACT_FILES.handover.fileName}.`
  )
  return lines.join('\n')
}

function formatReviewerPrompt(): string {
  return [
    `The task is in ${TASK_PATH}.`,
    `The report of the developer is in /report/${CONTRACT_FILES.report.fileName}.`,
    'The work is in /work.',
    `Write the review to /session/${CONTRACT_FILES.review.fileName}.`
  ].join('\n')
}

type TModelUsage = {
  readonly inputTokens?: number | undefined
  readonly outputTokens?: number | undefined
  readonly cachedInputTokens?: number | undefined
  readonly totalTokens?: number | undefined
}

function readSessionUsage(usage: TModelUsage): TSessionUsage {
  return {
    inputTokens: usage.inputTokens ?? 0,
    outputTokens: usage.outputTokens ?? 0,
    cachedInputTokens: usage.cachedInputTokens ?? 0,
    totalTokens: usage.totalTokens ?? 0
  }
}

async function readFileIfPresent(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}

async function readTaskProjectRules(
  rulesDirectory: string | undefined,
  targetPaths: readonly string[]
): Promise<readonly TProjectRule[]> {
  if (rulesDirectory === undefined) {
    return []
  }
  return selectProjectRules(await readProjectRules(rulesDirectory), targetPaths)
}

function createDeveloperRequestContext(
  taskFolder: TTaskFolder,
  session: TTaskSession,
  projectRules: readonly TProjectRule[]
) {
  const requestContext = createSessionRequestContext({
    taskFileDirectory: taskFolder.taskFileDirectory,
    sessionDirectory: session.sessionDirectory,
    workDirectory: taskFolder.workDirectory,
    sessionsDirectory: taskFolder.sessionsDirectory
  })
  setProjectRules(requestContext, projectRules)
  return requestContext
}

function createReviewerRequestContext(
  taskFolder: TTaskFolder,
  session: TTaskSession,
  reviewedSession: TTaskSession,
  projectRules: readonly TProjectRule[]
) {
  const requestContext = createSessionRequestContext({
    taskFileDirectory: taskFolder.taskFileDirectory,
    sessionDirectory: session.sessionDirectory,
    workDirectory: taskFolder.workDirectory,
    reportDirectory: reviewedSession.sessionDirectory
  })
  setProjectRules(requestContext, projectRules)
  return requestContext
}

async function checkTaskSessionLimit(
  taskFolder: TTaskFolder,
  maxTaskSessions: number
): Promise<void> {
  const journal = await readTaskJournal(taskFolder)
  const startedSessionCount = journal.filter((record) => record.type === 'session-started').length
  if (startedSessionCount >= maxTaskSessions) {
    throw new DevelopAndReviewError(
      'TASK_SESSION_LIMIT_REACHED',
      `The task ${taskFolder.taskId} has spent its ${String(maxTaskSessions)} sessions`,
      { taskId: taskFolder.taskId, maxTaskSessions }
    )
  }
}

async function finishWithContractFile(
  taskFolder: TTaskFolder,
  session: TTaskSession,
  agentId: string,
  status: string,
  kind: TContractKind,
  usage: TSessionUsage
): Promise<string> {
  const { fileName } = CONTRACT_FILES[kind]
  const text = await readFileIfPresent(join(session.sessionDirectory, fileName))
  if (text === undefined) {
    await finishTaskSession(taskFolder, {
      number: session.number,
      status,
      contractFiles: [],
      usage
    })
    throw new DevelopAndReviewError(
      'CONTRACT_FILE_MISSING',
      `The session ${String(session.number)} of ${agentId} ended without ${fileName}`,
      { agentId, sessionNumber: session.number, kind }
    )
  }
  const check = checkContractFile(kind, text)
  if (!check.isValid) {
    await finishTaskSession(taskFolder, {
      number: session.number,
      status,
      contractFiles: [],
      usage
    })
    throw new DevelopAndReviewError(
      'CONTRACT_FILE_INVALID',
      `The session ${String(session.number)} of ${agentId} wrote ${fileName} out of its form`,
      {
        agentId,
        sessionNumber: session.number,
        kind,
        missingSections: check.missingSections.join(', '),
        emptySections: check.emptySections.join(', '),
        characterCount: check.characterCount,
        maxCharacterCount: check.maxCharacterCount
      }
    )
  }
  await finishTaskSession(taskFolder, {
    number: session.number,
    status,
    contractFiles: [{ kind, fileName }],
    usage
  })
  return `${session.sessionPath}/${fileName}`
}

export function createDevelopAndReviewSteps({
  developerAgentsBySpecialty,
  reviewerAgentsBySpecialty,
  tasksDirectory,
  maxReviewRounds,
  maxDeveloperSessions,
  maxTaskSessions,
  rulesDirectory
}: IDevelopAndReviewWorkflowOptions) {
  const roundStep = createStep({
    id: 'develop-and-review-round',
    inputSchema: pendingRoundSchema,
    outputSchema: reviewedRoundSchema,
    execute: async ({ inputData, runId, tracingContext }) => {
      const tracingOptions = tracingContext ? { tracingContext } : {}
      const { taskId, task, specialty, targetPaths } = inputData
      const round = inputData.round + 1
      const developerAgent = developerAgentsBySpecialty[specialty]
      const reviewerAgent = reviewerAgentsBySpecialty[specialty]
      const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
      const projectRules = await readTaskProjectRules(rulesDirectory, targetPaths)
      const startSession = async (agent: Agent, role: string) => {
        await checkTaskSessionLimit(taskFolder, maxTaskSessions)
        return startTaskSession(taskFolder, {
          runId,
          workflowId: WORKFLOW_ID,
          agentId: agent.id,
          role,
          labels: { round, specialty }
        })
      }
      let handoverPath: string | undefined

      for (
        let developerSessionCount = 1;
        developerSessionCount <= maxDeveloperSessions;
        developerSessionCount += 1
      ) {
        const developerSession = await startSession(developerAgent, 'developer')
        const session = await developerAgent.generate(
          formatDeveloperPrompt(inputData.reviewPath, handoverPath),
          {
            structuredOutput: { schema: developmentSchema, jsonPromptInjection: 'auto' },
            requestContext: createDeveloperRequestContext(
              taskFolder,
              developerSession,
              projectRules
            ),
            ...tracingOptions
          }
        )
        const developerUsage = readSessionUsage(session.totalUsage)
        if (session.tripwire) {
          await finishTaskSession(taskFolder, {
            number: developerSession.number,
            status: 'stopped',
            contractFiles: [],
            usage: developerUsage
          })
          throw new DevelopAndReviewError('DEVELOPER_SESSION_STOPPED', session.tripwire.reason, {
            specialty,
            round,
            developerSessionCount,
            processorId: session.tripwire.processorId ?? 'unknown'
          })
        }
        if (session.finishReason === 'aborted') {
          await finishTaskSession(taskFolder, {
            number: developerSession.number,
            status: 'aborted',
            contractFiles: [],
            usage: developerUsage
          })
          throw new DevelopAndReviewError(
            'DEVELOPER_SESSION_ABORTED',
            'A developer session was aborted at its duration limit',
            { specialty, round, developerSessionCount }
          )
        }
        const development = developmentSchema.safeParse(session.object)
        if (!development.success) {
          await finishTaskSession(taskFolder, {
            number: developerSession.number,
            status: 'result-missing',
            contractFiles: [],
            usage: developerUsage
          })
          throw new DevelopAndReviewError(
            'DEVELOPER_RESULT_MISSING',
            'A developer session ended without a status',
            { specialty, round, developerSessionCount }
          )
        }
        const { status } = development.data
        if (status === 'handover') {
          handoverPath = await finishWithContractFile(
            taskFolder,
            developerSession,
            developerAgent.id,
            status,
            'handover',
            developerUsage
          )
          continue
        }
        await finishWithContractFile(
          taskFolder,
          developerSession,
          developerAgent.id,
          status,
          'report',
          developerUsage
        )

        const reviewerSession = await startSession(reviewerAgent, 'reviewer')
        const review = await reviewerAgent.generate(formatReviewerPrompt(), {
          structuredOutput: { schema: reviewSchema, jsonPromptInjection: 'auto' },
          requestContext: createReviewerRequestContext(
            taskFolder,
            reviewerSession,
            developerSession,
            projectRules
          ),
          ...tracingOptions
        })
        const reviewerUsage = readSessionUsage(review.totalUsage)
        if (review.tripwire) {
          await finishTaskSession(taskFolder, {
            number: reviewerSession.number,
            status: 'stopped',
            contractFiles: [],
            usage: reviewerUsage
          })
          throw new DevelopAndReviewError('REVIEWER_SESSION_STOPPED', review.tripwire.reason, {
            specialty,
            round,
            processorId: review.tripwire.processorId ?? 'unknown'
          })
        }
        if (review.finishReason === 'aborted') {
          await finishTaskSession(taskFolder, {
            number: reviewerSession.number,
            status: 'aborted',
            contractFiles: [],
            usage: reviewerUsage
          })
          throw new DevelopAndReviewError(
            'REVIEWER_SESSION_ABORTED',
            'A reviewer session was aborted at its duration limit',
            { specialty, round }
          )
        }
        const reviewResult = reviewSchema.safeParse(review.object)
        if (!reviewResult.success) {
          await finishTaskSession(taskFolder, {
            number: reviewerSession.number,
            status: 'result-missing',
            contractFiles: [],
            usage: reviewerUsage
          })
          throw new DevelopAndReviewError(
            'REVIEWER_RESULT_MISSING',
            'A reviewer session ended without a verdict',
            { specialty, round }
          )
        }
        const { verdict } = reviewResult.data
        const reviewPath = await finishWithContractFile(
          taskFolder,
          reviewerSession,
          reviewerAgent.id,
          verdict,
          'review',
          reviewerUsage
        )
        return {
          taskId,
          task,
          taskDirectory: taskFolder.taskDirectory,
          specialty,
          targetPaths,
          round,
          developerSessionCount,
          verdict,
          reviewPath
        }
      }

      throw new DevelopAndReviewError(
        'DEVELOPER_SESSION_LIMIT_REACHED',
        'The developer handed the task over in every session of the round',
        { specialty, round, maxDeveloperSessions }
      )
    }
  })

  const startStep = createStep({
    id: 'start-develop-and-review',
    inputSchema: taskSchema,
    outputSchema: pendingRoundSchema,
    execute: async ({ inputData }) => ({ ...inputData, round: 0 })
  })

  const finishStep = createStep({
    id: 'finish-develop-and-review',
    inputSchema: reviewedRoundSchema,
    outputSchema: workflowOutputSchema,
    execute: async ({ inputData }) => ({
      taskId: inputData.taskId,
      taskDirectory: inputData.taskDirectory,
      specialty: inputData.specialty,
      round: inputData.round,
      developerSessionCount: inputData.developerSessionCount,
      verdict: inputData.verdict,
      reviewPath: inputData.reviewPath
    })
  })

  const isRoundFinal = async ({ inputData }: { inputData: TReviewedRound }) =>
    inputData.verdict === 'approve' || inputData.round >= maxReviewRounds

  return { startStep, roundStep, isRoundFinal, finishStep }
}

export function createDevelopAndReviewWorkflow(options: IDevelopAndReviewWorkflowOptions) {
  const { startStep, roundStep, isRoundFinal, finishStep } = createDevelopAndReviewSteps(options)

  return createWorkflow({
    id: WORKFLOW_ID,
    inputSchema: startStep.inputSchema,
    outputSchema: finishStep.outputSchema
  })
    .then(startStep)
    .dountil(roundStep, isRoundFinal)
    .then(finishStep)
    .commit()
}
