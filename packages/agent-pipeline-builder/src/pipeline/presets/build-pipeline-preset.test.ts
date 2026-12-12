import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../../agent/presets/build-agent-preset.js'
import type { TLimitSetting } from '../../shared/limits/limits.types.js'
import type { TPipelineGivenDocument } from '../scopes/step/documents/pipeline-given-documents.types.js'

import { buildPipelinePreset } from './build-pipeline-preset.js'
import type {
  TPipelineCyclePresetDefinition,
  TPipelinePreset,
  TPipelinePresetDefinition,
  TPipelineStepPreset
} from './pipeline-presets.types.js'

const AGENT_PRESET_BY_NAME = {
  architect: buildAgentPreset({ role: 'architect' }),
  developer: buildAgentPreset({ role: 'developer' }),
  reviewer: buildAgentPreset({ role: 'reviewer' })
}

const DESIGN_CYCLE_DEFINITION = {
  name: 'design',
  round: {
    steps: {
      work: { agentPresetName: 'architect', resultDocumentKind: 'design' },
      review: { agentPresetName: 'reviewer' }
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

const DEVELOP_CYCLE_DEFINITION = {
  name: 'develop',
  round: {
    steps: {
      work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
      review: { agentPresetName: 'reviewer' }
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

const DESIGN_THEN_DEVELOP_PRESET_DEFINITION = {
  cycles: [
    DESIGN_CYCLE_DEFINITION,
    { ...DEVELOP_CYCLE_DEFINITION, givenDocuments: [{ cycleName: 'design', stepKind: 'work' }] }
  ]
} as const satisfies TPipelinePresetDefinition

const WORKFLOW_DESIGN_REVIEW_SESSION_TASK = {
  firstRound:
    'Read the given documents and review the design of this round against the task and the code of the work folder. Finish your findings and submit your verdict when the review is done.',
  laterRound:
    'Read the given documents and review the design of this round against the task and the code of the work folder. Check that each finding of the previous round is resolved. Finish your findings and submit your verdict when the review is done.'
} as const

const WORKFLOW_DESIGN_CYCLE_DEFINITION = {
  ...DESIGN_CYCLE_DEFINITION,
  round: {
    steps: {
      ...DESIGN_CYCLE_DEFINITION.round.steps,
      review: { agentPresetName: 'reviewer', sessionTask: WORKFLOW_DESIGN_REVIEW_SESSION_TASK }
    }
  }
} as const satisfies TPipelineCyclePresetDefinition

const WORKFLOW_PIPELINE_PRESET_DEFINITION_BY_NAME = {
  'develop-and-review': { cycles: [DEVELOP_CYCLE_DEFINITION] },
  'design-and-review': { cycles: [WORKFLOW_DESIGN_CYCLE_DEFINITION] },
  'design-then-develop': {
    cycles: [
      WORKFLOW_DESIGN_CYCLE_DEFINITION,
      { ...DEVELOP_CYCLE_DEFINITION, givenDocuments: [{ cycleName: 'design', stepKind: 'work' }] }
    ]
  }
} as const satisfies Readonly<Record<string, TPipelinePresetDefinition>>

const WORKFLOW_SESSION_DOCUMENTS = [
  {
    pipelineName: 'develop-and-review',
    cycleName: 'develop',
    stepKind: 'work',
    roundNumber: 1,
    documents: ['task']
  },
  {
    pipelineName: 'develop-and-review',
    cycleName: 'develop',
    stepKind: 'work',
    roundNumber: 2,
    documents: ['task', 'report of the previous round', 'findings of the previous round']
  },
  {
    pipelineName: 'develop-and-review',
    cycleName: 'develop',
    stepKind: 'review',
    roundNumber: 1,
    documents: ['task', 'report of the current round']
  },
  {
    pipelineName: 'develop-and-review',
    cycleName: 'develop',
    stepKind: 'review',
    roundNumber: 2,
    documents: ['task', 'report of the current round', 'findings of the previous round']
  },
  {
    pipelineName: 'design-and-review',
    cycleName: 'design',
    stepKind: 'work',
    roundNumber: 1,
    documents: ['task']
  },
  {
    pipelineName: 'design-and-review',
    cycleName: 'design',
    stepKind: 'work',
    roundNumber: 2,
    documents: ['task', 'design of the previous round', 'findings of the previous round']
  },
  {
    pipelineName: 'design-and-review',
    cycleName: 'design',
    stepKind: 'review',
    roundNumber: 1,
    documents: ['task', 'design of the current round']
  },
  {
    pipelineName: 'design-and-review',
    cycleName: 'design',
    stepKind: 'review',
    roundNumber: 2,
    documents: ['task', 'design of the current round', 'findings of the previous round']
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'design',
    stepKind: 'work',
    roundNumber: 1,
    documents: ['task']
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'design',
    stepKind: 'work',
    roundNumber: 2,
    documents: ['task', 'design of the previous round', 'findings of the previous round']
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'design',
    stepKind: 'review',
    roundNumber: 1,
    documents: ['task', 'design of the current round']
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'design',
    stepKind: 'review',
    roundNumber: 2,
    documents: ['task', 'design of the current round', 'findings of the previous round']
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'develop',
    stepKind: 'work',
    roundNumber: 1,
    documents: ['task', 'design of the cycle design']
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'develop',
    stepKind: 'work',
    roundNumber: 2,
    documents: [
      'task',
      'design of the cycle design',
      'report of the previous round',
      'findings of the previous round'
    ]
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'develop',
    stepKind: 'review',
    roundNumber: 1,
    documents: ['task', 'design of the cycle design', 'report of the current round']
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'develop',
    stepKind: 'review',
    roundNumber: 2,
    documents: [
      'task',
      'design of the cycle design',
      'report of the current round',
      'findings of the previous round'
    ]
  }
] as const

const DEVELOP_WORK_SESSION_TASK = {
  firstRound:
    'Read the given documents and work on the task. Finish your report when the work is done.',
  laterRound:
    'The review of the previous round found problems in the work. Read the given documents and fix each problem. Finish your report when the work is done.'
} as const

const DESIGN_WORK_SESSION_TASK = {
  firstRound:
    'Read the given documents and work on the task. Finish your design when the work is done.',
  laterRound:
    'The review of the previous round found problems in the work. Read the given documents and fix each problem. Finish your design when the work is done.'
} as const

const REVIEW_SESSION_TASK = {
  firstRound:
    'Read the given documents and review the work of this round against the task. Finish your findings and submit your verdict when the review is done.',
  laterRound:
    'Read the given documents and review the work of this round against the task. Check that each finding of the previous round is resolved. Finish your findings and submit your verdict when the review is done.'
} as const

const DEVELOP_AFTER_DESIGN_WORK_SESSION_TASK = {
  firstRound:
    'Read the given documents and work on the task. Do the work according to the given documents of the earlier cycles. Finish your report when the work is done.',
  laterRound:
    'The review of the previous round found problems in the work. Read the given documents and fix each problem. Do the work according to the given documents of the earlier cycles. Finish your report when the work is done.'
} as const

const REVIEW_AFTER_DESIGN_SESSION_TASK = {
  firstRound:
    'Read the given documents and review the work of this round against the task. Check that the work follows the given documents of the earlier cycles. Finish your findings and submit your verdict when the review is done.',
  laterRound:
    'Read the given documents and review the work of this round against the task. Check that the work follows the given documents of the earlier cycles. Check that each finding of the previous round is resolved. Finish your findings and submit your verdict when the review is done.'
} as const

const WORKFLOW_SESSION_TASKS = [
  {
    pipelineName: 'develop-and-review',
    cycleName: 'develop',
    stepKind: 'work',
    sessionTask: DEVELOP_WORK_SESSION_TASK
  },
  {
    pipelineName: 'develop-and-review',
    cycleName: 'develop',
    stepKind: 'review',
    sessionTask: REVIEW_SESSION_TASK
  },
  {
    pipelineName: 'design-and-review',
    cycleName: 'design',
    stepKind: 'work',
    sessionTask: DESIGN_WORK_SESSION_TASK
  },
  {
    pipelineName: 'design-and-review',
    cycleName: 'design',
    stepKind: 'review',
    sessionTask: WORKFLOW_DESIGN_REVIEW_SESSION_TASK
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'design',
    stepKind: 'work',
    sessionTask: DESIGN_WORK_SESSION_TASK
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'design',
    stepKind: 'review',
    sessionTask: WORKFLOW_DESIGN_REVIEW_SESSION_TASK
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'develop',
    stepKind: 'work',
    sessionTask: DEVELOP_AFTER_DESIGN_WORK_SESSION_TASK
  },
  {
    pipelineName: 'design-then-develop',
    cycleName: 'develop',
    stepKind: 'review',
    sessionTask: REVIEW_AFTER_DESIGN_SESSION_TASK
  }
] as const

const WORKFLOW_CYCLE_NAMES = [
  { pipelineName: 'develop-and-review', cycleNames: ['develop'] },
  { pipelineName: 'design-and-review', cycleNames: ['design'] },
  { pipelineName: 'design-then-develop', cycleNames: ['design', 'develop'] }
] as const

const WORKFLOW_ROUND_LIMIT_INSTRUCTIONS =
  'The cycle of the pipeline you work in has a limit on its rounds, and the first round counts too. Leave nothing for a later round that you can finish in this one.'

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }

  return null
}

function describeGivenDocument(givenDocument: TPipelineGivenDocument): string {
  switch (givenDocument.source) {
    case 'task':
      return 'task'
    case 'cycle':
      return givenDocument.documentKind + ' of the cycle ' + givenDocument.cycleName
    case 'round':
      return givenDocument.documentKind + ' of the ' + givenDocument.round + ' round'
    case 'handover':
      return 'handover'
  }
}

function listSessionDocuments(
  stepPreset: TPipelineStepPreset,
  roundNumber: number
): readonly string[] {
  const hasPreviousRound = roundNumber > 1

  return stepPreset.givenDocuments
    .filter(
      (givenDocument) =>
        givenDocument.source !== 'handover' &&
        (hasPreviousRound || givenDocument.source !== 'round' || givenDocument.round !== 'previous')
    )
    .map(describeGivenDocument)
}

function listGivenDocumentDescriptions(
  stepPreset: TPipelineStepPreset,
  source: TPipelineGivenDocument['source']
): readonly string[] {
  return stepPreset.givenDocuments
    .filter((givenDocument) => givenDocument.source === source)
    .map((givenDocument) => givenDocument.description)
}

function listSwitchedOnLimits(
  scopeName: string,
  limitSettings: Readonly<Record<string, TLimitSetting<string> | null>>
): readonly string[] {
  return Object.entries(limitSettings)
    .filter(([, limitSetting]) => limitSetting !== null)
    .map(([limit]) => limit + ' of ' + scopeName)
}

function listSwitchedOnPipelineLimits(pipelinePreset: TPipelinePreset): readonly string[] {
  return [
    ...listSwitchedOnLimits('the pipeline', pipelinePreset.limits),
    ...pipelinePreset.cycles.flatMap((cyclePreset) => [
      ...listSwitchedOnLimits('the cycle ' + cyclePreset.name, cyclePreset.limits),
      ...listSwitchedOnLimits(
        'the round of the cycle ' + cyclePreset.name,
        cyclePreset.round.limits
      ),
      ...listSwitchedOnLimits(
        'the work step of the cycle ' + cyclePreset.name,
        cyclePreset.round.steps.work.limits
      ),
      ...listSwitchedOnLimits(
        'the review step of the cycle ' + cyclePreset.name,
        cyclePreset.round.steps.review.limits
      )
    ])
  ]
}

describe('buildPipelinePreset', () => {
  it('builds the cycles in the order of the definition', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.map((cyclePreset) => cyclePreset.name)).toStrictEqual([
      'design',
      'develop'
    ])
  })

  it('gives each step the agent preset that the definition names', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round: { steps } }) => [
        steps.work.agentPresetName,
        steps.review.agentPresetName
      ])
    ).toStrictEqual([
      ['architect', 'reviewer'],
      ['developer', 'reviewer']
    ])
  })

  it('ends the work step with the document that the definition names and the review step with findings', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round: { steps } }) => [
        steps.work.resultDocumentKind,
        steps.review.resultDocumentKind
      ])
    ).toStrictEqual([
      ['design', 'findings'],
      ['report', 'findings']
    ])
  })

  it('orders the steps of a round by their kind, the work step first', () => {
    const reviewFirstCycleDefinition = {
      name: 'develop',
      round: {
        steps: {
          review: { agentPresetName: 'reviewer' },
          work: { agentPresetName: 'developer', resultDocumentKind: 'report' }
        }
      }
    } as const satisfies TPipelineCyclePresetDefinition

    const pipelinePreset = buildPipelinePreset(
      { cycles: [reviewFirstCycleDefinition] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map((cyclePreset) => Object.keys(cyclePreset.round.steps))
    ).toStrictEqual([['work', 'review']])
  })

  it('gives the work step the task, the documents given to its cycle and the results of the previous round', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.at(-1)?.round.steps.work.givenDocuments).toMatchObject([
      { source: 'task' },
      { source: 'cycle', cycleName: 'design', stepKind: 'work', documentKind: 'design' },
      { source: 'round', round: 'previous', stepKind: 'work', documentKind: 'report' },
      { source: 'round', round: 'previous', stepKind: 'review', documentKind: 'findings' },
      { source: 'handover' }
    ])
  })

  it('gives the review step the task, the documents given to its cycle, the result of the work step of its round and the findings of the previous round', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.at(-1)?.round.steps.review.givenDocuments).toMatchObject([
      { source: 'task' },
      { source: 'cycle', cycleName: 'design', stepKind: 'work', documentKind: 'design' },
      { source: 'round', round: 'current', stepKind: 'work', documentKind: 'report' },
      { source: 'round', round: 'previous', stepKind: 'review', documentKind: 'findings' },
      { source: 'handover' }
    ])
  })

  it('gives the results of earlier cycles in the order of the definition, each as the result document of the named step', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          DESIGN_CYCLE_DEFINITION,
          {
            ...DEVELOP_CYCLE_DEFINITION,
            givenDocuments: [
              { cycleName: 'design', stepKind: 'review' },
              { cycleName: 'design', stepKind: 'work' }
            ]
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.at(-1)?.round.steps.work.givenDocuments.slice(0, 3)).toMatchObject(
      [
        { source: 'task' },
        { source: 'cycle', cycleName: 'design', stepKind: 'review', documentKind: 'findings' },
        { source: 'cycle', cycleName: 'design', stepKind: 'work', documentKind: 'design' }
      ]
    )
  })

  it('describes the task to each session as the task', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round: { steps } }) => [
        listGivenDocumentDescriptions(steps.work, 'task'),
        listGivenDocumentDescriptions(steps.review, 'task')
      ])
    ).toStrictEqual([[['The task.'], ['The task.']]])
  })

  it('describes a result of an earlier cycle by its document kind, the kind of the step that wrote it and the name of the cycle', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          DESIGN_CYCLE_DEFINITION,
          {
            ...DEVELOP_CYCLE_DEFINITION,
            givenDocuments: [
              { cycleName: 'design', stepKind: 'work' },
              { cycleName: 'design', stepKind: 'review' }
            ]
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round: { steps } }) =>
        listGivenDocumentDescriptions(steps.work, 'cycle')
      )
    ).toStrictEqual([
      [],
      [
        'The design that the work step of the cycle "design" wrote in its last round.',
        'The findings that the review step of the cycle "design" wrote in its last round.'
      ]
    ])
  })

  it('describes a result of the same cycle by its document kind, the kind of the step that wrote it and its round', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.map(({ round: { steps } }) => [
        listGivenDocumentDescriptions(steps.work, 'round'),
        listGivenDocumentDescriptions(steps.review, 'round')
      ])
    ).toStrictEqual([
      [
        [
          'The report that the work step wrote in the previous round.',
          'The findings that the review step wrote in the previous round.'
        ],
        [
          'The report that the work step wrote in this round.',
          'The findings that the review step wrote in the previous round.'
        ]
      ]
    ])
  })

  it('fails when two cycles have the same name', () => {
    const buildError = catchError(() =>
      buildPipelinePreset(
        { cycles: [DEVELOP_CYCLE_DEFINITION, DEVELOP_CYCLE_DEFINITION] },
        AGENT_PRESET_BY_NAME
      )
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-cycle-name-repeated',
      details: { cycleName: 'develop' }
    })
  })

  it.each([
    { givenDocumentCycleName: 'planning' },
    { givenDocumentCycleName: 'develop' },
    { givenDocumentCycleName: 'release' }
  ])(
    'fails when a cycle is given the result of a step of the cycle "$givenDocumentCycleName", which does not come before it',
    ({ givenDocumentCycleName }) => {
      const buildError = catchError(() =>
        buildPipelinePreset(
          {
            cycles: [
              DESIGN_CYCLE_DEFINITION,
              {
                ...DEVELOP_CYCLE_DEFINITION,
                givenDocuments: [{ cycleName: givenDocumentCycleName, stepKind: 'work' }]
              },
              { ...DEVELOP_CYCLE_DEFINITION, name: 'release' }
            ]
          },
          AGENT_PRESET_BY_NAME
        )
      )

      expect(buildError).toMatchObject({
        name: 'AgentPipelineBuilderError',
        code: 'pipeline-earlier-cycle-not-found',
        details: { cycleName: 'develop', givenDocumentCycleName }
      })
    }
  )

  it.each([{ agentPresetName: 'tester' }, { agentPresetName: 'constructor' }])(
    'fails when a step names the agent preset "$agentPresetName", which is not built',
    ({ agentPresetName }) => {
      const buildError = catchError(() =>
        buildPipelinePreset(
          {
            cycles: [
              {
                name: 'develop',
                round: {
                  steps: {
                    work: { agentPresetName: 'developer', resultDocumentKind: 'report' },
                    review: { agentPresetName }
                  }
                }
              }
            ]
          },
          AGENT_PRESET_BY_NAME
        )
      )

      expect(buildError).toMatchObject({
        name: 'AgentPipelineBuilderError',
        code: 'pipeline-agent-preset-not-found',
        details: { cycleName: 'develop', stepKind: 'review', agentPresetName }
      })
    }
  )

  it('fails when the agent of a work step does not have the tool that finishes its document', () => {
    const agentPresetByName = {
      ...AGENT_PRESET_BY_NAME,
      developer: buildAgentPreset({ role: 'developer', tools: [] })
    }

    const buildError = catchError(() =>
      buildPipelinePreset({ cycles: [DEVELOP_CYCLE_DEFINITION] }, agentPresetByName)
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-step-agent-without-tool',
      details: {
        cycleName: 'develop',
        stepKind: 'work',
        agentPresetName: 'developer',
        agentTool: 'finish-document'
      }
    })
  })

  it('fails when the agent of a review step does not have the tool that submits a verdict', () => {
    const agentPresetByName = {
      ...AGENT_PRESET_BY_NAME,
      reviewer: buildAgentPreset({ role: 'reviewer', tools: ['finish-document'] })
    }

    const buildError = catchError(() =>
      buildPipelinePreset({ cycles: [DEVELOP_CYCLE_DEFINITION] }, agentPresetByName)
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-step-agent-without-tool',
      details: {
        cycleName: 'develop',
        stepKind: 'review',
        agentPresetName: 'reviewer',
        agentTool: 'submit-verdict'
      }
    })
  })

  it('fails when the agent of a work step does not write the document that the step names', () => {
    const buildError = catchError(() =>
      buildPipelinePreset(
        {
          cycles: [
            {
              name: 'develop',
              round: {
                steps: {
                  work: { agentPresetName: 'developer', resultDocumentKind: 'design' },
                  review: { agentPresetName: 'reviewer' }
                }
              }
            }
          ]
        },
        AGENT_PRESET_BY_NAME
      )
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-step-agent-without-result-document',
      details: {
        cycleName: 'develop',
        stepKind: 'work',
        agentPresetName: 'developer',
        documentKind: 'design'
      }
    })
  })

  it('fails when the agent of a review step does not write findings', () => {
    const agentPresetByName = {
      ...AGENT_PRESET_BY_NAME,
      reviewer: buildAgentPreset({ role: 'reviewer', writtenDocumentKinds: ['handover'] })
    }

    const buildError = catchError(() =>
      buildPipelinePreset({ cycles: [DEVELOP_CYCLE_DEFINITION] }, agentPresetByName)
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-step-agent-without-result-document',
      details: {
        cycleName: 'develop',
        stepKind: 'review',
        agentPresetName: 'reviewer',
        documentKind: 'findings'
      }
    })
  })
  it('builds the setting of every limit of the pipeline from the maximum of the definition, the unit of the limit and its default stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        limits: {
          duration: 7_200_000,
          'token-count': 5_000_000,
          cost: 20_000_000,
          'pipeline-step-count': 12,
          'agent-session-count': 16
        },
        cycles: [DEVELOP_CYCLE_DEFINITION]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.limits).toStrictEqual({
      duration: { maximum: 7_200_000, unit: 'millisecond', stopEffect: 'end-after-agent-step' },
      'token-count': { maximum: 5_000_000, unit: 'token', stopEffect: 'end-after-agent-step' },
      cost: { maximum: 20_000_000, unit: 'microdollar', stopEffect: 'end-after-agent-step' },
      'pipeline-step-count': { maximum: 12, unit: 'count', stopEffect: 'end-after-pipeline-step' },
      'agent-session-count': { maximum: 16, unit: 'count', stopEffect: 'end-after-agent-session' }
    })
  })

  it('keeps every limit of the pipeline switched off when the definition does not set it', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.limits).toStrictEqual({
      duration: null,
      'token-count': null,
      cost: null,
      'pipeline-step-count': null,
      'agent-session-count': null
    })
  })

  it('uses the stop effect that the definition gives a limit of the pipeline instead of the default one', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        limits: { cost: 20_000_000 },
        limitStopEffects: { cost: 'end-after-pipeline-step' },
        cycles: [DEVELOP_CYCLE_DEFINITION]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.limits.cost).toStrictEqual({
      maximum: 20_000_000,
      unit: 'microdollar',
      stopEffect: 'end-after-pipeline-step'
    })
  })

  it('keeps a limit of the pipeline switched off when the definition gives it only a stop effect', () => {
    const pipelinePreset = buildPipelinePreset(
      { limitStopEffects: { cost: 'end-after-cycle' }, cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.limits.cost).toBeNull()
  })
})

describe('buildPipelinePreset for the workflows of agent-pipeline', () => {
  it.each(WORKFLOW_SESSION_DOCUMENTS)(
    'gives the $stepKind session of round $roundNumber in the cycle $cycleName of $pipelineName the documents that its workflow gives',
    ({ pipelineName, cycleName, stepKind, roundNumber, documents }) => {
      const pipelinePreset = buildPipelinePreset(
        WORKFLOW_PIPELINE_PRESET_DEFINITION_BY_NAME[pipelineName],
        AGENT_PRESET_BY_NAME
      )

      const sessionDocuments = pipelinePreset.cycles
        .filter((cyclePreset) => cyclePreset.name === cycleName)
        .map((cyclePreset) => listSessionDocuments(cyclePreset.round.steps[stepKind], roundNumber))

      expect(sessionDocuments).toStrictEqual([documents])
    }
  )

  it.each(WORKFLOW_SESSION_TASKS)(
    'tells the $stepKind sessions in the cycle $cycleName of $pipelineName what to do without naming a file',
    ({ pipelineName, cycleName, stepKind, sessionTask }) => {
      const pipelinePreset = buildPipelinePreset(
        WORKFLOW_PIPELINE_PRESET_DEFINITION_BY_NAME[pipelineName],
        AGENT_PRESET_BY_NAME
      )

      expect(
        pipelinePreset.cycles
          .filter((cyclePreset) => cyclePreset.name === cycleName)
          .map((cyclePreset) => cyclePreset.round.steps[stepKind].sessionTask)
      ).toStrictEqual([sessionTask])
    }
  )

  it.each(WORKFLOW_CYCLE_NAMES)(
    'limits every cycle of $pipelineName to three rounds and lets the running round finish, as its workflow does',
    ({ pipelineName, cycleNames }) => {
      const pipelinePreset = buildPipelinePreset(
        WORKFLOW_PIPELINE_PRESET_DEFINITION_BY_NAME[pipelineName],
        AGENT_PRESET_BY_NAME
      )

      expect(
        pipelinePreset.cycles.map((cyclePreset) => cyclePreset.limits['round-count'])
      ).toStrictEqual(
        cycleNames.map(() => ({ maximum: 3, unit: 'count', stopEffect: 'end-after-round' }))
      )
    }
  )

  it.each(WORKFLOW_CYCLE_NAMES)(
    'switches on no limit of $pipelineName but the round limits of its cycles, as its workflow has no other',
    ({ pipelineName, cycleNames }) => {
      const pipelinePreset = buildPipelinePreset(
        WORKFLOW_PIPELINE_PRESET_DEFINITION_BY_NAME[pipelineName],
        AGENT_PRESET_BY_NAME
      )

      expect(listSwitchedOnPipelineLimits(pipelinePreset)).toStrictEqual(
        cycleNames.map((cycleName) => 'round-count of the cycle ' + cycleName)
      )
    }
  )

  it.each(WORKFLOW_CYCLE_NAMES)(
    'tells every session of $pipelineName about the round limit of its cycle and about no other limit',
    ({ pipelineName, cycleNames }) => {
      const pipelinePreset = buildPipelinePreset(
        WORKFLOW_PIPELINE_PRESET_DEFINITION_BY_NAME[pipelineName],
        AGENT_PRESET_BY_NAME
      )

      expect(
        pipelinePreset.cycles.flatMap((cyclePreset) => [
          cyclePreset.round.steps.work.limitInstructions,
          cyclePreset.round.steps.review.limitInstructions
        ])
      ).toStrictEqual(
        cycleNames.flatMap(() => [
          [WORKFLOW_ROUND_LIMIT_INSTRUCTIONS],
          [WORKFLOW_ROUND_LIMIT_INSTRUCTIONS]
        ])
      )
    }
  )
})

const ESCALATE_ALWAYS = [{ handler: 'escalate', runCondition: 'always' }] as const

const ESCALATE_EVERY_END = {
  'after-stop': ESCALATE_ALWAYS,
  'after-failure': ESCALATE_ALWAYS,
  'after-incomplete-end': ESCALATE_ALWAYS
} as const

const START_NEXT_FROM_HANDOVER_TWICE = [
  { handler: 'start-next-from-handover', runCondition: 'repeats-remain', maximumRepeatCount: 2 },
  { handler: 'escalate', runCondition: 'repeats-exhausted' }
] as const

const RETRY_ONCE = [
  { handler: 'retry', runCondition: 'repeats-remain', maximumRepeatCount: 1 }
] as const

function changeDevelopWorkStep(
  workStepChanges: Partial<TPipelineCyclePresetDefinition['round']['steps']['work']>
): TPipelineCyclePresetDefinition {
  return {
    ...DEVELOP_CYCLE_DEFINITION,
    round: {
      steps: {
        work: { ...DEVELOP_CYCLE_DEFINITION.round.steps.work, ...workStepChanges },
        review: DEVELOP_CYCLE_DEFINITION.round.steps.review
      }
    }
  }
}

describe('buildPipelinePreset with stop handlers', () => {
  it('lets every step start a next session from the handover twice after a stop or an incomplete end and escalate a failure', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles.flatMap(({ round: { steps } }) => [
        steps.work.stopHandlers,
        steps.review.stopHandlers
      ])
    ).toStrictEqual(
      Array.from({ length: 4 }, () => ({
        'after-stop': START_NEXT_FROM_HANDOVER_TWICE,
        'after-failure': ESCALATE_ALWAYS,
        'after-incomplete-end': START_NEXT_FROM_HANDOVER_TWICE
      }))
    )
  })

  it('lets the pipeline, its cycles and their rounds escalate every end of the scope in them', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect([
      pipelinePreset.stopHandlers,
      ...pipelinePreset.cycles.flatMap((cyclePreset) => [
        cyclePreset.stopHandlers,
        cyclePreset.round.stopHandlers
      ])
    ]).toStrictEqual(Array.from({ length: 5 }, () => ESCALATE_EVERY_END))
  })

  it('replaces the handlers of a trigger that the definition of a scope sets and keeps the others', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        stopHandlers: { 'after-stop': [] },
        cycles: [
          {
            ...changeDevelopWorkStep({ stopHandlers: { 'after-stop': RETRY_ONCE } }),
            stopHandlers: { 'after-failure': [] }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )
    const cyclePreset = pipelinePreset.cycles[0]

    expect({
      pipeline: pipelinePreset.stopHandlers,
      cycle: cyclePreset?.stopHandlers,
      work: cyclePreset?.round.steps.work.stopHandlers
    }).toStrictEqual({
      pipeline: { ...ESCALATE_EVERY_END, 'after-stop': [] },
      cycle: { ...ESCALATE_EVERY_END, 'after-failure': [] },
      work: {
        'after-stop': RETRY_ONCE,
        'after-failure': ESCALATE_ALWAYS,
        'after-incomplete-end': START_NEXT_FROM_HANDOVER_TWICE
      }
    })
  })

  it('takes the stop handlers of a round from its definition', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          {
            ...DEVELOP_CYCLE_DEFINITION,
            round: { ...DEVELOP_CYCLE_DEFINITION.round, stopHandlers: { 'after-stop': [] } }
          }
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles[0]?.round.stopHandlers).toStrictEqual({
      ...ESCALATE_EVERY_END,
      'after-stop': []
    })
  })

  it('gives a step that starts a next session from the handover the handover after its other documents', () => {
    const pipelinePreset = buildPipelinePreset(
      { cycles: [DEVELOP_CYCLE_DEFINITION] },
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles[0]?.round.steps.work.givenDocuments.at(-1)).toStrictEqual({
      source: 'handover',
      description: expect.stringContaining('handover')
    })
  })

  it('gives no handover to a step whose stop handlers start no next session from the handover', () => {
    const pipelinePreset = buildPipelinePreset(
      {
        cycles: [
          changeDevelopWorkStep({
            stopHandlers: { 'after-stop': RETRY_ONCE, 'after-incomplete-end': ESCALATE_ALWAYS }
          })
        ]
      },
      AGENT_PRESET_BY_NAME
    )

    expect(
      pipelinePreset.cycles[0]?.round.steps.work.givenDocuments.map(({ source }) => source)
    ).not.toContain('handover')
  })

  it('fails when a step starts a next session from the handover of an agent that writes no handover', () => {
    const buildError = catchError(() =>
      buildPipelinePreset(
        { cycles: [DEVELOP_CYCLE_DEFINITION] },
        {
          ...AGENT_PRESET_BY_NAME,
          developer: buildAgentPreset({ role: 'developer', writtenDocumentKinds: ['report'] })
        }
      )
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-step-agent-without-handover',
      details: { cycleName: 'develop', stepKind: 'work', agentPresetName: 'developer' }
    })
  })

  it('fails when a handler runs while repeats remain and no repeat comes at it or after it', () => {
    const buildError = catchError(() =>
      buildPipelinePreset(
        {
          cycles: [
            changeDevelopWorkStep({
              stopHandlers: {
                'after-stop': [{ handler: 'escalate', runCondition: 'repeats-remain' }]
              }
            })
          ]
        },
        AGENT_PRESET_BY_NAME
      )
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-stop-handler-without-repeat',
      details: {
        scope: 'pipeline-step',
        cycleName: 'develop',
        stepKind: 'work',
        trigger: 'after-stop',
        handlerIndex: '0'
      }
    })
  })

  it('fails when a handler runs once repeats are exhausted and no repeat comes before it', () => {
    const buildError = catchError(() =>
      buildPipelinePreset(
        {
          stopHandlers: {
            'after-failure': [
              { handler: 'escalate', runCondition: 'repeats-exhausted' },
              { handler: 'retry', runCondition: 'always', maximumRepeatCount: 1 }
            ]
          },
          cycles: [DEVELOP_CYCLE_DEFINITION]
        },
        AGENT_PRESET_BY_NAME
      )
    )

    expect(buildError).toMatchObject({
      name: 'AgentPipelineBuilderError',
      code: 'pipeline-stop-handler-without-repeat',
      details: { scope: 'pipeline', trigger: 'after-failure', handlerIndex: '0' }
    })
  })
})
