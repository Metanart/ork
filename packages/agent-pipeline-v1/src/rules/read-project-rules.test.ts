import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { readProjectRules } from './read-project-rules.js'

let rulesDirectory: string

beforeEach(async () => {
  rulesDirectory = await mkdtemp(join(tmpdir(), 'project-rules-'))
})

afterEach(async () => {
  await rm(rulesDirectory, { recursive: true, force: true })
})

async function writeRule(filePath: string, text: string): Promise<void> {
  const path = join(rulesDirectory, filePath)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, text)
}

describe('readProjectRules', () => {
  it('reads the paths and the text of a rule', async () => {
    await writeRule(
      'testing-rules.md',
      "---\npaths:\n  - '**/*.test.ts'\n---\n\n# Testing Rules\n\n- Use fake timers.\n"
    )

    const rules = await readProjectRules(rulesDirectory)

    expect(rules).toEqual([
      {
        filePath: 'testing-rules.md',
        paths: ['**/*.test.ts'],
        text: '# Testing Rules\n\n- Use fake timers.'
      }
    ])
  })

  it('reads a rule with Windows line ends', async () => {
    await writeRule(
      'testing-rules.md',
      "---\r\npaths:\r\n  - '**/*.test.ts'\r\n---\r\n\r\n# Testing\r\n"
    )

    const rules = await readProjectRules(rulesDirectory)

    expect(rules).toEqual([
      { filePath: 'testing-rules.md', paths: ['**/*.test.ts'], text: '# Testing' }
    ])
  })

  it('reads a rule without front matter as a rule for every path', async () => {
    await writeRule('ts-general-rules.md', '# TypeScript General Rules\n')

    const rules = await readProjectRules(rulesDirectory)

    expect(rules).toEqual([
      { filePath: 'ts-general-rules.md', paths: [], text: '# TypeScript General Rules' }
    ])
  })

  it('reads the rules of nested folders in the order of their paths', async () => {
    await writeRule('ts-general-rules.md', '# TypeScript')
    await writeRule('js/js-general-rules.md', '# JavaScript')

    const rules = await readProjectRules(rulesDirectory)

    expect(rules.map((rule) => rule.filePath)).toEqual([
      'js/js-general-rules.md',
      'ts-general-rules.md'
    ])
  })

  it('skips the files that are not markdown', async () => {
    await writeRule('ts-general-rules.md', '# TypeScript')
    await writeRule('notes.txt', 'Not a rule.')

    const rules = await readProjectRules(rulesDirectory)

    expect(rules.map((rule) => rule.filePath)).toEqual(['ts-general-rules.md'])
  })

  it('fails with RULE_FRONT_MATTER_INVALID when the paths of a rule are not a list of strings', async () => {
    await writeRule('web-rules.md', "---\npaths: 'apps/client/**'\n---\n\n# Web\n")

    await expect(readProjectRules(rulesDirectory)).rejects.toMatchObject({
      code: 'RULE_FRONT_MATTER_INVALID',
      details: { filePath: 'web-rules.md' }
    })
  })

  it('fails with RULES_DIRECTORY_MISSING when the folder of the rules does not exist', async () => {
    const missingDirectory = join(rulesDirectory, 'missing')

    await expect(readProjectRules(missingDirectory)).rejects.toMatchObject({
      code: 'RULES_DIRECTORY_MISSING',
      details: { rulesDirectory: missingDirectory }
    })
  })
})
