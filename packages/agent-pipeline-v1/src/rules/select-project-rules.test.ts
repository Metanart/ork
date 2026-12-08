import { describe, expect, it } from 'vitest'

import type { TProjectRule } from './project-rule.types.js'
import { selectProjectRules } from './select-project-rules.js'

function createRule(filePath: string, paths: readonly string[]): TProjectRule {
  return { filePath, paths, text: `# ${filePath}` }
}

function selectFilePaths(rules: readonly TProjectRule[], targetPaths: readonly string[]) {
  return selectProjectRules(rules, targetPaths).map((rule) => rule.filePath)
}

describe('selectProjectRules', () => {
  it('keeps a rule without paths for any target', () => {
    const rules = [createRule('general.md', [])]

    expect(selectFilePaths(rules, ['apps/client'])).toEqual(['general.md'])
  })

  it('keeps a rule whose paths cover the target folder', () => {
    const rules = [createRule('node.md', ['apps/server/**', 'packages/agent-pipeline/**'])]

    expect(selectFilePaths(rules, ['packages/agent-pipeline'])).toEqual(['node.md'])
  })

  it('keeps a rule whose paths cover a file inside the target folder', () => {
    const rules = [createRule('testing.md', ['**/*.test.ts'])]

    expect(selectFilePaths(rules, ['packages/agent-pipeline'])).toEqual(['testing.md'])
  })

  it('keeps a rule whose paths lie inside the target folder', () => {
    const rules = [createRule('node.md', ['packages/agent-pipeline/**'])]

    expect(selectFilePaths(rules, ['packages'])).toEqual(['node.md'])
  })

  it('keeps a rule whose paths cover the target file', () => {
    const rules = [createRule('node.md', ['packages/agent-pipeline/**'])]

    expect(selectFilePaths(rules, ['packages/agent-pipeline/src/mastra/index.ts'])).toEqual([
      'node.md'
    ])
  })

  it('drops a rule whose paths lie in another folder', () => {
    const rules = [createRule('web.md', ['apps/client/**', 'packages/design-system/**'])]

    expect(selectFilePaths(rules, ['packages/agent-pipeline'])).toEqual([])
  })

  it('drops a rule whose folder only begins with the name of the target folder', () => {
    const rules = [createRule('node.md', ['packages/agent-pipeline/**'])]

    expect(selectFilePaths(rules, ['packages/agent'])).toEqual([])
  })

  it('keeps a rule when its paths cover any of the target paths', () => {
    const rules = [createRule('web.md', ['apps/client/**'])]

    expect(selectFilePaths(rules, ['packages/agent-pipeline', 'apps/client/src'])).toEqual([
      'web.md'
    ])
  })

  it('keeps the order of the rules', () => {
    const rules = [createRule('b.md', []), createRule('a.md', [])]

    expect(selectFilePaths(rules, ['apps/client'])).toEqual(['b.md', 'a.md'])
  })
})
