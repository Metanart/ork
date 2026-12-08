import { describe, expect, it } from 'vitest'

import type { TAgentDocumentKind } from '../../agent-document/types/agent-document-kind.types.js'

import { AGENT_PIPELINE_TOOL_DESCRIPTIONS } from './agent-pipeline-tool-description.js'

const DOCUMENT_PATHS: Readonly<Record<TAgentDocumentKind, string>> = {
  task: '/work/task.md',
  plan: '/work/plan.md',
  analysis: '/work/analysis.md',
  design: '/work/design.md',
  diagnosis: '/work/diagnosis.md',
  report: '/work/report.md',
  handover: '/work/handover.md',
  findings: '/work/findings.md',
  reference: '/work/reference.md'
}

describe('AGENT_PIPELINE_TOOL_DESCRIPTIONS', () => {
  it('shows the report as an example of a document to finish', () => {
    expect(
      AGENT_PIPELINE_TOOL_DESCRIPTIONS['finish-document']({ documentPaths: DOCUMENT_PATHS })
    ).toMatch(/^Finishes a document you wrote in this session, such as \/work\/report\.md, /)
  })

  it('names the findings that the verdict needs', () => {
    expect(
      AGENT_PIPELINE_TOOL_DESCRIPTIONS['submit-verdict']({ documentPaths: DOCUMENT_PATHS })
    ).toContain('write /work/findings.md and finish it with finish-document first.')
  })
})
