import type { TContractFileCheck, TContractForm } from './contract-file.types.js'

const HEADING_PATTERN = /^## (.+?)\s*$/

export function formatContractTemplate(form: TContractForm): string {
  return form.sections.map(({ heading, guidance }) => `## ${heading}\n\n${guidance}\n`).join('\n')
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

export function readContractSection(text: string, heading: string): string | undefined {
  return readSections(text).get(heading)
}

export function checkContractFile(form: TContractForm, text: string): TContractFileCheck {
  const { sections, maxCharacterCount } = form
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
