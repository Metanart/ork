import { join } from 'node:path'

import type { TGivenDocument } from '@/agents'

import { PipelineError } from './pipeline-error.js'
import type {
  TFindSessionDocumentPathOptions,
  TResolvePipelineGivenDocumentsOptions,
  TStepGivenDocument,
  TStepGivenDocumentSource
} from './pipeline-run.types.js'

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
    .find((session) => session.stepKind === stepKind)
    ?.finishedDocuments.find((sessionDocument) => sessionDocument.kind === documentKind)
  if (finishedDocument === undefined) {
    throw new PipelineError(
      'PIPELINE_DOCUMENT_MISSING',
      `The cycle "${cycleName}" has no finished document "${documentKind}" of its ${stepKind} step`,
      { cycleName, stepKind, documentKind }
    )
  }
  return join(taskDirectory, finishedDocument.path)
}

export function resolvePipelineGivenDocuments(
  options: TResolvePipelineGivenDocumentsOptions
): TGivenDocument[] {
  const { pipelineRun, stepPreset, taskFile } = options
  return stepPreset.givenDocuments.flatMap((givenDocument) => {
    const { description } = givenDocument
    if (givenDocument.source === 'task') {
      return [{ path: taskFile, description }]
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
