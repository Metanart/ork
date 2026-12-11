import { describe, expect, it } from 'vitest'

import { buildAgentPreset } from '../../agent/presets/build-agent-preset.js'
import type { TPipelineGivenDocument } from '../scopes/step/documents/pipeline-given-documents.types.js'

import { buildPipelinePreset } from './build-pipeline-preset.js'
import type {
  TPipelineCyclePresetDefinition,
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

const WORKFLOW_PIPELINE_PRESET_DEFINITION_BY_NAME = {
  'develop-and-review': { cycles: [DEVELOP_CYCLE_DEFINITION] },
  'design-and-review': { cycles: [DESIGN_CYCLE_DEFINITION] },
  'design-then-develop': DESIGN_THEN_DEVELOP_PRESET_DEFINITION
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
        hasPreviousRound || givenDocument.source !== 'round' || givenDocument.round !== 'previous'
    )
    .map(describeGivenDocument)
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

    expect(pipelinePreset.cycles.at(-1)?.round.steps.work.givenDocuments).toStrictEqual([
      { source: 'task' },
      { source: 'cycle', cycleName: 'design', stepKind: 'work', documentKind: 'design' },
      { source: 'round', round: 'previous', stepKind: 'work', documentKind: 'report' },
      { source: 'round', round: 'previous', stepKind: 'review', documentKind: 'findings' }
    ])
  })

  it('gives the review step the task, the documents given to its cycle, the result of the work step of its round and the findings of the previous round', () => {
    const pipelinePreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PRESET_DEFINITION,
      AGENT_PRESET_BY_NAME
    )

    expect(pipelinePreset.cycles.at(-1)?.round.steps.review.givenDocuments).toStrictEqual([
      { source: 'task' },
      { source: 'cycle', cycleName: 'design', stepKind: 'work', documentKind: 'design' },
      { source: 'round', round: 'current', stepKind: 'work', documentKind: 'report' },
      { source: 'round', round: 'previous', stepKind: 'review', documentKind: 'findings' }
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

    expect(pipelinePreset.cycles.at(-1)?.round.steps.work.givenDocuments.slice(0, 3)).toStrictEqual(
      [
        { source: 'task' },
        { source: 'cycle', cycleName: 'design', stepKind: 'review', documentKind: 'findings' },
        { source: 'cycle', cycleName: 'design', stepKind: 'work', documentKind: 'design' }
      ]
    )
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
})
