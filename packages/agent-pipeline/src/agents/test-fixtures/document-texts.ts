import type { TDocumentKindPreset } from '@metanart/agent-pipeline-builder'

export function writeFilledDocumentText({ sections }: TDocumentKindPreset): string {
  return sections
    .filter((section) => section.isRequired)
    .map((section) => '## ' + section.heading + '\n\nThe text of this section.\n')
    .join('\n')
}
