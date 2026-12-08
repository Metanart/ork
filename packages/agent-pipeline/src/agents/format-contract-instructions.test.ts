import { describe, expect, it } from 'vitest'

import { CONTRACT_FILES, formatContractTemplate } from '@/contracts'

import { formatContractInstructions } from './format-contract-instructions.js'

describe('formatContractInstructions', () => {
  it.each(['report', 'handover'] as const)(
    'gives the template and the size limit of the %s under its title',
    (kind) => {
      const instructions = formatContractInstructions([
        { kind: 'report', title: 'The report' },
        { kind: 'handover', title: 'The handover' }
      ])

      expect(instructions).toContain(formatContractTemplate(kind))
      expect(instructions).toContain(
        `at most ${String(CONTRACT_FILES[kind].maxCharacterCount)} characters:\n\n${formatContractTemplate(kind)}`
      )
    }
  )

  it('leaves out the forms it is not asked for', () => {
    const instructions = formatContractInstructions([{ kind: 'review', title: 'The review' }])

    expect(instructions).toContain('The review, at most')
    expect(instructions).not.toContain(formatContractTemplate('report'))
  })
})
