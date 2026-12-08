import { formatContractTemplate } from '@/contracts'

import { AGENT_DOCUMENT_KINDS } from '../../../../agent-pipeline-builder/src/agent-document/agent-document-kind.js'

import type { TTitledDocumentKind } from './format-contract-instructions.types.js'

export function formatContractInstructions(kinds: readonly TTitledDocumentKind[]): string {
  const forms = kinds.map(({ kind, title }) => {
    const { form } = AGENT_DOCUMENT_KINDS[kind]
    return `${title}, at most ${String(form.maxCharacterCount)} characters:\n\n${formatContractTemplate(form)}`
  })
  return [
    'Forms of your files:',
    '',
    'Keep every heading of a form as it is and write your text under each heading in place of its guidance. Leave no section empty.',
    '',
    ...forms
  ].join('\n')
}
