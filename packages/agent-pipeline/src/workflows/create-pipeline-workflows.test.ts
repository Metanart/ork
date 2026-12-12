import { describe, expect, it } from 'vitest'

import { buildPipelinePreset } from '@metanart/agent-pipeline-builder'

import {
  createScriptedPipelineAgents,
  DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
  DOCUMENT_KIND_PRESET_BY_KIND
} from '@/test-fixtures'

import { createPipelineWorkflows } from './create-pipeline-workflows.js'

describe('createPipelineWorkflows', () => {
  it('builds a workflow for each pipeline preset with the name of the preset as its id', () => {
    const { agentByName, agentPresetByName } = createScriptedPipelineAgents()
    const designThenDevelopPreset = buildPipelinePreset(
      DESIGN_THEN_DEVELOP_PIPELINE_PRESET_DEFINITION,
      agentPresetByName
    )
    const [, developCyclePreset] = designThenDevelopPreset.cycles
    if (developCyclePreset === undefined) {
      throw new Error('The pipeline preset of the test has no cycle "develop"')
    }

    const workflowByName = createPipelineWorkflows({
      pipelinePresetByName: {
        'design-then-develop': designThenDevelopPreset,
        'develop-and-review': { ...designThenDevelopPreset, cycles: [developCyclePreset] }
      },
      agentByName,
      agentPresetByName,
      documentKindPresetByKind: DOCUMENT_KIND_PRESET_BY_KIND,
      tasksDirectory: 'tasks',
      issueSource: {
        openIssues: [],
        readIssue: () => Promise.reject(new Error('The test reads no issue'))
      }
    })

    expect(
      Object.entries(workflowByName).map(([pipelinePresetName, workflow]) => [
        pipelinePresetName,
        workflow.id
      ])
    ).toEqual([
      ['design-then-develop', 'design-then-develop'],
      ['develop-and-review', 'develop-and-review']
    ])
  })
})
