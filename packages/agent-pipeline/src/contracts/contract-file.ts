import type { TContractFile, TContractFileCheck, TContractKind } from './contract-file.types.js'

const NOTHING_TO_SAY = 'Write "None" when nothing is.'

export const CONTRACT_FILES = {
  report: {
    fileName: 'report.md',
    maxCharacterCount: 8_000,
    sections: [
      { heading: 'Changes', guidance: 'What you changed, file by file.' },
      {
        heading: 'Decisions',
        guidance: 'What you decided and why. Write "None" when nothing was decided.'
      },
      { heading: 'Open questions', guidance: `What is unclear or left open. ${NOTHING_TO_SAY}` }
    ]
  },
  handover: {
    fileName: 'handover.md',
    maxCharacterCount: 8_000,
    sections: [
      { heading: 'Done', guidance: 'What is finished, file by file.' },
      { heading: 'In progress', guidance: 'What is started and where it stopped.' },
      { heading: 'Next steps', guidance: 'The next steps in order.' },
      { heading: 'Open questions', guidance: `What is unclear. ${NOTHING_TO_SAY}` }
    ]
  },
  review: {
    fileName: 'review.md',
    maxCharacterCount: 8_000,
    sections: [
      {
        heading: 'Findings',
        guidance:
          'Every finding: the file, what is wrong and what is expected instead. Write "None" when there are none.'
      }
    ]
  }
} as const satisfies Record<TContractKind, TContractFile>

const HEADING_PATTERN = /^## (.+?)\s*$/

export function formatContractTemplate(kind: TContractKind): string {
  return CONTRACT_FILES[kind].sections
    .map(({ heading, guidance }) => `## ${heading}\n\n${guidance}\n`)
    .join('\n')
}

function readSections(text: string): ReadonlyMap<string, string> {
  const sections = new Map<string, string[]>()
  let currentLines: string[] | undefined
  for (const line of text.split(/\r?\n/)) {
    const heading = HEADING_PATTERN.exec(line)?.[1]
    if (heading !== undefined) {
      currentLines = []
      sections.set(heading, currentLines)
      continue
    }
    currentLines?.push(line)
  }
  return new Map(
    [...sections].map(([heading, lines]) => [heading, lines.join('\n').trim()] as const)
  )
}

export function checkContractFile(kind: TContractKind, text: string): TContractFileCheck {
  const { sections, maxCharacterCount } = CONTRACT_FILES[kind]
  const sectionTexts = readSections(text)
  const missingSections = sections
    .filter(({ heading }) => !sectionTexts.has(heading))
    .map(({ heading }) => heading)
  const emptySections = sections
    .filter(({ heading, guidance }) => {
      const sectionText = sectionTexts.get(heading)
      return sectionText !== undefined && (sectionText === '' || sectionText === guidance)
    })
    .map(({ heading }) => heading)
  const characterCount = text.length
  return {
    isValid:
      missingSections.length === 0 &&
      emptySections.length === 0 &&
      characterCount <= maxCharacterCount,
    missingSections,
    emptySections,
    characterCount,
    maxCharacterCount
  }
}
