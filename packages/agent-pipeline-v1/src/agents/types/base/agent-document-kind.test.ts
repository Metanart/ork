import { describe, expect, it } from 'vitest'

import { checkContractFile } from '@/contracts'

import { AGENT_DOCUMENT_KINDS } from './agent-document-kind.js'

describe('AGENT_DOCUMENT_KINDS', () => {
  it('describes every kind under its own name', () => {
    for (const [kind, details] of Object.entries(AGENT_DOCUMENT_KINDS)) {
      expect(details.kind).toBe(kind)
    }
  })

  it.each([
    { kind: 'report', headings: ['Changes', 'Decisions', 'Open questions'] },
    { kind: 'handover', headings: ['Done', 'In progress', 'Next steps', 'Open questions'] },
    { kind: 'findings', headings: ['Findings'] },
    {
      kind: 'diagnosis',
      headings: ['Symptom', 'Reproduction', 'Cause', 'Evidence', 'Proposed fix']
    }
  ] as const)('expects the sections $headings in the $kind', ({ kind, headings }) => {
    const { form } = AGENT_DOCUMENT_KINDS[kind]
    const text = headings.map((heading) => `## ${heading}\n\nNone.\n`).join('\n')

    expect(checkContractFile(form, text)).toMatchObject({ isValid: true })
    expect(checkContractFile(form, '')).toMatchObject({ missingSections: headings })
  })

  it.each(['report', 'handover', 'findings', 'diagnosis'] as const)(
    'limits the %s to 8000 characters',
    (kind) => {
      expect(AGENT_DOCUMENT_KINDS[kind].form.maxCharacterCount).toBe(8_000)
    }
  )

  it.each(['report', 'findings', 'plan', 'analysis', 'design', 'diagnosis'] as const)(
    'asks for the uncovered part of an unfinished %s under the heading "Not covered"',
    (kind) => {
      expect(AGENT_DOCUMENT_KINDS[kind].unfinishedGuidance).toContain('"Not covered"')
    }
  )

  it.each(['task', 'handover', 'reference'] as const)(
    'gives no guidance for an unfinished %s',
    (kind) => {
      expect(AGENT_DOCUMENT_KINDS[kind]).not.toHaveProperty('unfinishedGuidance')
    }
  )
})
