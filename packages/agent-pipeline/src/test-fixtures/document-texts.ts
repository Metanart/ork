import type { TDocumentKindPreset } from '@metanart/agent-pipeline-builder'

const FILLED_SECTION_TEXT = 'The text of this section.'

export function writeFilledDocumentText(
  { sections }: TDocumentKindPreset,
  sectionText: string = FILLED_SECTION_TEXT
): string {
  return sections
    .filter((section) => section.isRequired)
    .map((section) => '## ' + section.heading + '\n\n' + sectionText + '\n')
    .join('\n')
}
