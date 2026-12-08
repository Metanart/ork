import { describe, expect, it } from 'vitest'

import { formatContractTemplate } from '@/contracts'

import { AGENT_DOCUMENT_KINDS } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'

import { formatContractInstructions } from './format-contract-instructions.js'

describe('formatContractInstructions', () => {
  it.each(['report', 'handover'] as const)(
    'gives the template and the size limit of the %s under its title',
    (kind) => {
      const { form } = AGENT_DOCUMENT_KINDS[kind]

      const instructions = formatContractInstructions([
        { kind: 'report', title: 'The report' },
        { kind: 'handover', title: 'The handover' }
      ])

      expect(instructions).toContain(
        `at most ${String(form.maxCharacterCount)} characters:\n\n${formatContractTemplate(form)}`
      )
    }
  )

  it('gives the form of the findings', () => {
    const instructions = formatContractInstructions([{ kind: 'findings', title: 'The findings' }])

    expect(instructions).toContain(
      `The findings, at most 8000 characters:\n\n${formatContractTemplate(AGENT_DOCUMENT_KINDS.findings.form)}`
    )
  })

  it('leaves out the forms it is not asked for', () => {
    const instructions = formatContractInstructions([{ kind: 'findings', title: 'The findings' }])

    expect(instructions).not.toContain(formatContractTemplate(AGENT_DOCUMENT_KINDS.report.form))
  })
})
