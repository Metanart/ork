import type {
  TPipelineStepPresetBuildParameters,
  TPipelineStepSessionTask
} from './pipeline-presets.types.js'

const SENTENCE_SEPARATOR = ' '
const FIRST_ROUND_WORK_SENTENCE = 'Read the given documents and work on the task.'
const LATER_ROUND_WORK_SENTENCES = [
  'The review of the previous round found problems in the work.',
  'Read the given documents and fix each problem.'
] as const
const EARLIER_CYCLES_WORK_SENTENCE =
  'Do the work according to the given documents of the earlier cycles.'
const REVIEW_SENTENCE =
  'Read the given documents and review the work of this round against the task.'
const EARLIER_CYCLES_REVIEW_SENTENCE =
  'Check that the work follows the given documents of the earlier cycles.'
const LATER_ROUND_REVIEW_SENTENCE = 'Check that each finding of the previous round is resolved.'

function joinSentences(sentences: readonly (string | null)[]): string {
  return sentences.filter((sentence) => sentence !== null).join(SENTENCE_SEPARATOR)
}

function buildWorkSessionTask(
  parameters: TPipelineStepPresetBuildParameters
): TPipelineStepSessionTask {
  const earlierCyclesSentence =
    parameters.cycleGivenDocuments.length === 0 ? null : EARLIER_CYCLES_WORK_SENTENCE
  const finishSentence =
    'Finish your ' + parameters.resultDocumentKindByStepKind.work + ' when the work is done.'

  return {
    firstRound: joinSentences([FIRST_ROUND_WORK_SENTENCE, earlierCyclesSentence, finishSentence]),
    laterRound: joinSentences([
      ...LATER_ROUND_WORK_SENTENCES,
      earlierCyclesSentence,
      finishSentence
    ])
  }
}

function buildReviewSessionTask(
  parameters: TPipelineStepPresetBuildParameters
): TPipelineStepSessionTask {
  const earlierCyclesSentence =
    parameters.cycleGivenDocuments.length === 0 ? null : EARLIER_CYCLES_REVIEW_SENTENCE
  const finishSentence =
    'Finish your ' +
    parameters.resultDocumentKindByStepKind.review +
    ' and submit your verdict when the review is done.'

  return {
    firstRound: joinSentences([REVIEW_SENTENCE, earlierCyclesSentence, finishSentence]),
    laterRound: joinSentences([
      REVIEW_SENTENCE,
      earlierCyclesSentence,
      LATER_ROUND_REVIEW_SENTENCE,
      finishSentence
    ])
  }
}

function buildDefaultSessionTask(
  parameters: TPipelineStepPresetBuildParameters
): TPipelineStepSessionTask {
  switch (parameters.stepKind) {
    case 'work':
      return buildWorkSessionTask(parameters)
    case 'review':
      return buildReviewSessionTask(parameters)
  }
}

export function buildPipelineStepSessionTask(
  parameters: TPipelineStepPresetBuildParameters
): TPipelineStepSessionTask {
  const defaultSessionTask = buildDefaultSessionTask(parameters)
  const customSessionTask = parameters.stepDefinition.sessionTask ?? {}

  return {
    firstRound: customSessionTask.firstRound ?? defaultSessionTask.firstRound,
    laterRound: customSessionTask.laterRound ?? defaultSessionTask.laterRound
  }
}
