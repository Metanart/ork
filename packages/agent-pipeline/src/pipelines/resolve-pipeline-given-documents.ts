import { join } from 'node:path'

import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import type { TGivenDocument } from '@/agents'

import { PipelineError } from './pipeline-error.js'
import type {
  TFindSessionDocumentPathOptions,
  TPipelineSession,
  TResolvePipelineGivenDocumentsOptions,
  TStepGivenDocument,
  TStepGivenDocumentSource
} from './pipeline-run.types.js'

const HANDOVER_DOCUMENT_KIND = 'handover' satisfies TWrittenDocumentKind

function findStepGivenDocumentSource(
  givenDocument: TStepGivenDocument,
  { pipelineRun, cycleRun, currentRoundSessions }: TResolvePipelineGivenDocumentsOptions
): TStepGivenDocumentSource | undefined {
  if (givenDocument.source === 'cycle') {
    const { cycleName } = givenDocument
    const earlierCycleRun = pipelineRun.cycles.find(
      (startedCycleRun) => startedCycleRun.name === cycleName
    )
    return { cycleName, sessions: earlierCycleRun?.rounds.at(-1)?.sessions ?? [] }
  }
  if (givenDocument.round === 'current') {
    return { cycleName: cycleRun.name, sessions: currentRoundSessions }
  }
  const previousRound = cycleRun.rounds.at(-1)
  return previousRound === undefined
    ? undefined
    : { cycleName: cycleRun.name, sessions: previousRound.sessions }
}

function findSessionDocumentPath({
  taskDirectory,
  cycleName,
  sessions,
  stepKind,
  documentKind
}: TFindSessionDocumentPathOptions): string {
  const finishedDocument = sessions
    .filter((session) => session.stepKind === stepKind)
    .flatMap(({ finishedDocuments }) => finishedDocuments)
    .filter((sessionDocument) => sessionDocument.kind === documentKind)
    .at(-1)
  if (finishedDocument === undefined) {
    throw new PipelineError(
      'PIPELINE_DOCUMENT_MISSING',
      `The cycle "${cycleName}" has no finished document "${documentKind}" of its ${stepKind} step`,
      { cycleName, stepKind, documentKind }
    )
  }
  return join(taskDirectory, finishedDocument.path)
}

function resolveHandoverPaths(
  taskDirectory: string,
  handoverSession: TPipelineSession | undefined
): string[] {
  const handover = handoverSession?.finishedDocuments.find(
    ({ kind }) => kind === HANDOVER_DOCUMENT_KIND
  )
  return handover === undefined ? [] : [join(taskDirectory, handover.path)]
}

export function resolvePipelineGivenDocuments(
  options: TResolvePipelineGivenDocumentsOptions
): TGivenDocument[] {
  const { pipelineRun, stepPreset, taskFile, handoverSession } = options
  return stepPreset.givenDocuments.flatMap((givenDocument) => {
    const { description } = givenDocument
    if (givenDocument.source === 'task') {
      return [{ path: taskFile, description }]
    }
    if (givenDocument.source === 'handover') {
      return resolveHandoverPaths(pipelineRun.taskDirectory, handoverSession).map((path) => ({
        path,
        description
      }))
    }
    const documentSource = findStepGivenDocumentSource(givenDocument, options)
    if (documentSource === undefined) {
      return []
    }
    const path = findSessionDocumentPath({
      taskDirectory: pipelineRun.taskDirectory,
      ...documentSource,
      stepKind: givenDocument.stepKind,
      documentKind: givenDocument.documentKind
    })
    return [{ path, description }]
  })
}
