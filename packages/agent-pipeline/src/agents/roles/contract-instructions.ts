import { CONTRACT_FILES, formatContractTemplate, type TContractKind } from '@/contracts'

export function formatContractInstructions(
  kinds: readonly { readonly kind: TContractKind; readonly title: string }[]
): string {
  const forms = kinds.map(
    ({ kind, title }) =>
      `${title}, at most ${String(CONTRACT_FILES[kind].maxCharacterCount)} characters:\n\n${formatContractTemplate(kind)}`
  )
  return [
    'Forms of your files:',
    '',
    'Keep every heading of a form as it is and write your text under each heading in place of its guidance. Leave no section empty.',
    '',
    ...forms
  ].join('\n')
}
