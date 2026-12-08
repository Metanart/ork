import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import * as agentPipelineBuilder from './index.js'

const approvedValueExports: readonly string[] = [
  'AGENT_AFTER_STOP_HANDLER_WARNINGS',
  'AGENT_DOCUMENT_KIND_DETAILS',
  'AGENT_DOCUMENT_TEXTS',
  'AGENT_LIMIT_DESCRIPTIONS',
  'AGENT_LIMIT_NOUNS',
  'AGENT_PIPELINE_TOOL_DESCRIPTIONS',
  'AGENT_PROFILE_TEXTS',
  'AGENT_ROLE_DESCRIPTIONS',
  'AGENT_SCOPE_NAMES',
  'AGENT_SCOPE_PHASES',
  'AGENT_SCOPES',
  'AGENT_SPECIALIZATION_DESCRIPTIONS',
  'AGENT_STOP_EFFECT_WARNINGS',
  'AGENT_STOP_MODE_WARNINGS',
  'AGENT_STOP_WARNING_TEXTS',
  'AGENT_UPDATE_CHECKPOINT_TEXTS'
]

const approvedTypeExports: readonly string[] = [
  'TAgentAfterStopHandlerWarnings',
  'TAgentDocumentForm',
  'TAgentDocumentKind',
  'TAgentDocumentKindDetail',
  'TAgentDocumentKindDetails',
  'TAgentDocumentSection',
  'TAgentDocumentTexts',
  'TAgentEffort',
  'TAgentHandler',
  'TAgentHandlerTrigger',
  'TAgentInferenceGeography',
  'TAgentLimit',
  'TAgentLimitDescriptions',
  'TAgentLimitNouns',
  'TAgentLimitUnit',
  'TAgentModelPath',
  'TAgentPipelineToolDescriptions',
  'TAgentPipelineToolName',
  'TAgentProfileTexts',
  'TAgentRole',
  'TAgentRoleDescriptions',
  'TAgentScope',
  'TAgentScopeNames',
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
  'TAgentStopModeWarnings',
  'TAgentStopWarningTexts',
  'TAgentThinkingDisplay',
  'TAgentToolChoice',
  'TAgentUpdateCheckpointTexts',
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
