import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import * as agentPipelineBuilder from './index.js'

const approvedValueExports: readonly string[] = [
  'AGENT_AFTER_STOP_HANDLER_WARNINGS',
  'AGENT_DOCUMENT_KIND_UNFINISHED_GUIDANCES',
  'AGENT_ROLE_DESCRIPTIONS',
  'AGENT_SCOPE_PHASES',
  'AGENT_SCOPES',
  'AGENT_SPECIALIZATION_DESCRIPTIONS',
  'AGENT_STOP_EFFECT_WARNINGS',
  'AgentPresetDefinitionError',
  'buildAgentPreset'
]

const approvedTypeExports: readonly string[] = [
  'TAgentAfterStopHandlerWarnings',
  'TAgentDocumentKind',
  'TAgentDocumentKindUnfinishedGuidances',
  'TAgentEffort',
  'TAgentHandler',
  'TAgentHandlerTrigger',
  'TAgentInferenceGeography',
  'TAgentLimit',
  'TAgentLimitUnit',
  'TAgentModelPath',
  'TAgentPreset',
  'TAgentPresetDefinition',
  'TAgentPresetViolation',
  'TAgentRole',
  'TAgentRoleDescriptions',
  'TAgentScope',
  'TAgentScopeOutcome',
  'TAgentScopePhase',
  'TAgentScopeStatus',
  'TAgentSettings',
  'TAgentSpecialization',
  'TAgentSpecializationDescriptions',
  'TAgentSpeed',
  'TAgentStopAftermath',
  'TAgentStopCause',
  'TAgentStopEffect',
  'TAgentStopEffectByHardness',
  'TAgentStopEffectHardness',
  'TAgentStopEffectWarnings',
  'TAgentStopMode',
  'TAgentThinkingDisplay',
  'TAgentToolChoice',
  'TAgentToolName',
  'TAnthropicModelId',
  'TAnthropicModelPath',
  'TFirmAgentStopEffect',
  'THardAgentStopEffect',
  'TSoftAgentStopEffect'
]

const exportStatementPattern = /^export\s+(type\s+)?\{([^}]*)\}\s+from\s+'[^']+'$/gm
const exportKeywordPattern = /^export\b/gm
const exportSpecifierPattern = /^(type\s+)?(\w+)(?:\s+as\s+(\w+))?$/

function readEntryPointSource(): string {
  return readFileSync(new URL('./index.ts', import.meta.url), 'utf8')
}

function listTypeExports(source: string): readonly string[] {
  const statements = [...source.matchAll(exportStatementPattern)]
  const exportKeywordCount = [...source.matchAll(exportKeywordPattern)].length
  if (statements.length !== exportKeywordCount) {
    throw new Error('The entry point has an export the export list check cannot read')
  }
  return statements.flatMap(([, typeStatementModifier, specifierList = '']) =>
    specifierList
      .split(',')
      .map((specifier) => specifier.trim())
      .filter((specifier) => specifier !== '')
      .flatMap((specifier) => {
        const match = exportSpecifierPattern.exec(specifier)
        if (match === null) {
          throw new Error(
            `The entry point has an export specifier "${specifier}" the check cannot read`
          )
        }
        const [, typeSpecifierModifier, localName, exportedName] = match
        const isTypeExport =
          typeStatementModifier !== undefined || typeSpecifierModifier !== undefined
        return isTypeExport ? [exportedName ?? localName ?? ''] : []
      })
  )
}

describe('@metanart/agent-pipeline-builder export list', () => {
  it('exports exactly the approved values', () => {
    const valueExports = Object.keys(agentPipelineBuilder)

    expect([...valueExports].sort()).toEqual([...approvedValueExports].sort())
  })

  it('exports exactly the approved types', () => {
    const typeExports = listTypeExports(readEntryPointSource())

    expect([...typeExports].sort()).toEqual([...approvedTypeExports].sort())
  })
})
