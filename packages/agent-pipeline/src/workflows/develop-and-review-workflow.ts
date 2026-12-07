import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { Agent } from '@mastra/core/agent'
import { createStep, createWorkflow } from '@mastra/core/workflows'

import { AGENT_SPECIALTIES, HANDOVER_FILE_NAME } from '@/shared'
import {
  finishTaskSession,
  openTaskFolder,
  startTaskSession,
  type TTaskFolder,
  type TTaskSession
} from '@/tasks'
import { createSessionRequestContext } from '@/workspaces'

import { DevelopAndReviewError } from './develop-and-review-error.js'

const WORKFLOW_ID = 'develop-and-review'
const REPORT_FILE_NAME = 'report.md'
const REVIEW_FILE_NAME = 'review.md'

const specialtySchema = z.enum(AGENT_SPECIALTIES)

type TSpecialty = z.infer<typeof specialtySchema>

export interface IDevelopAndReviewWorkflowOptions {
  readonly developerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly reviewerAgentsBySpecialty: Readonly<Record<TSpecialty, Agent>>
  readonly tasksDirectory: string
  readonly maxReviewRounds: number
  readonly maxDeveloperSessions: number
}

interface IContractFile {
  readonly kind: string
  readonly fileName: string
}

const taskSchema = z.object({
  taskId: z.string(),
  task: z.string(),
  specialty: specialtySchema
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
  round: z.number(),
  developerSessionCount: z.number(),
  verdict: reviewSchema.shape.verdict,
  reviewPath: z.string()
})

const workflowOutputSchema = reviewedRoundSchema.omit({ task: true })

type TReviewedRound = z.infer<typeof reviewedRoundSchema>

function formatTaskPath(taskRelativePath: string): string {
  return `/task/${taskRelativePath}`
}

function formatDeveloperPrompt(reviewPath: string | undefined, handoverPath: string | undefined) {
  const lines = [`The task is in ${formatTaskPath('task.md')}.`]
  if (reviewPath) {
    lines.push(
      `The reviewer requested changes in ${formatTaskPath(reviewPath)}. Resolve every finding of that review.`
    )
  }
  if (handoverPath) {
    lines.push(
      `An earlier session of this task stopped close to its limit and left a handover in ${formatTaskPath(handoverPath)}. Read it first and continue from where that session stopped.`
    )
  }
  lines.push(
    `When the task is done, write the report to /session/${REPORT_FILE_NAME}.`,
    `When a reminder says the session is close to its limit, write the handover to /session/${HANDOVER_FILE_NAME}.`
  )
  return lines.join('\n')
}

function formatReviewerPrompt(reportPath: string): string {
  return [
    `The task is in ${formatTaskPath('task.md')}.`,
    `The report of the developer is in ${formatTaskPath(reportPath)}.`,
    'The work is in /work.',
    `Write the review to /session/${REVIEW_FILE_NAME}.`
  ].join('\n')
}

async function hasFile(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return false
    }
    throw error
  }
}

function createRequestContext(taskFolder: TTaskFolder, session: TTaskSession) {
  return createSessionRequestContext({
    taskDirectory: taskFolder.taskDirectory,
    sessionDirectory: session.sessionDirectory,
    workDirectory: taskFolder.workDirectory
  })
}

async function finishWithContractFile(
  taskFolder: TTaskFolder,
  session: TTaskSession,
  agentId: string,
  status: string,
  contractFile: IContractFile
): Promise<string> {
  if (!(await hasFile(join(session.sessionDirectory, contractFile.fileName)))) {
    await finishTaskSession(taskFolder, { number: session.number, status, contractFiles: [] })
    throw new DevelopAndReviewError(
      'CONTRACT_FILE_MISSING',
      `The session ${String(session.number)} of ${agentId} ended without ${contractFile.fileName}`,
      { agentId, sessionNumber: session.number, kind: contractFile.kind }
    )
  }
  await finishTaskSession(taskFolder, {
    number: session.number,
    status,
    contractFiles: [contractFile]
  })
  return `${session.sessionPath}/${contractFile.fileName}`
}

export function createDevelopAndReviewSteps({
  developerAgentsBySpecialty,
  reviewerAgentsBySpecialty,
  tasksDirectory,
  maxReviewRounds,
  maxDeveloperSessions
}: IDevelopAndReviewWorkflowOptions) {
  const roundStep = createStep({
    id: 'develop-and-review-round',
    inputSchema: pendingRoundSchema,
    outputSchema: reviewedRoundSchema,
    execute: async ({ inputData, runId, tracingContext }) => {
      const tracingOptions = tracingContext ? { tracingContext } : {}
      const { taskId, task, specialty } = inputData
      const round = inputData.round + 1
      const developerAgent = developerAgentsBySpecialty[specialty]
      const reviewerAgent = reviewerAgentsBySpecialty[specialty]
      const taskFolder = await openTaskFolder({ tasksDirectory, taskId, task })
      const startSession = (agent: Agent, role: string) =>
        startTaskSession(taskFolder, {
          runId,
          workflowId: WORKFLOW_ID,
          agentId: agent.id,
          role,
          labels: { round, specialty }
        })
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
            requestContext: createRequestContext(taskFolder, developerSession),
            ...tracingOptions
          }
        )
        if (session.tripwire) {
          await finishTaskSession(taskFolder, {
            number: developerSession.number,
            status: 'stopped',
            contractFiles: []
          })
          throw new DevelopAndReviewError('DEVELOPER_SESSION_STOPPED', session.tripwire.reason, {
            specialty,
            round,
            developerSessionCount,
            processorId: session.tripwire.processorId ?? 'unknown'
          })
        }
        const development = developmentSchema.safeParse(session.object)
        if (!development.success) {
          await finishTaskSession(taskFolder, {
            number: developerSession.number,
            status: 'result-missing',
            contractFiles: []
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
            { kind: 'handover', fileName: HANDOVER_FILE_NAME }
          )
          continue
        }
        const reportPath = await finishWithContractFile(
          taskFolder,
          developerSession,
          developerAgent.id,
          status,
          { kind: 'report', fileName: REPORT_FILE_NAME }
        )

        const reviewerSession = await startSession(reviewerAgent, 'reviewer')
        const review = await reviewerAgent.generate(formatReviewerPrompt(reportPath), {
          structuredOutput: { schema: reviewSchema, jsonPromptInjection: 'auto' },
          requestContext: createRequestContext(taskFolder, reviewerSession),
          ...tracingOptions
        })
        if (review.tripwire) {
          await finishTaskSession(taskFolder, {
            number: reviewerSession.number,
            status: 'stopped',
            contractFiles: []
          })
          throw new DevelopAndReviewError('REVIEWER_SESSION_STOPPED', review.tripwire.reason, {
            specialty,
            round,
            processorId: review.tripwire.processorId ?? 'unknown'
          })
        }
        const reviewResult = reviewSchema.safeParse(review.object)
        if (!reviewResult.success) {
          await finishTaskSession(taskFolder, {
            number: reviewerSession.number,
            status: 'result-missing',
            contractFiles: []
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
          { kind: 'review', fileName: REVIEW_FILE_NAME }
        )
        return {
          taskId,
          task,
          taskDirectory: taskFolder.taskDirectory,
          specialty,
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
