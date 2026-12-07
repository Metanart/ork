import { readdir, readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { parse } from 'yaml'

import type { TProjectRule } from './project-rule.types.js'
import { ruleFrontMatterSchema } from './project-rules.schemas.js'
import { ProjectRulesError } from './project-rules-error.js'

const RULE_FILE_EXTENSION = '.md'
const FRONT_MATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/

async function listRuleFiles(rulesDirectory: string): Promise<string[]> {
  try {
    const entries = await readdir(rulesDirectory, { recursive: true, withFileTypes: true })
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(RULE_FILE_EXTENSION))
      .map((entry) =>
        relative(rulesDirectory, join(entry.parentPath, entry.name)).split(sep).join('/')
      )
      .sort((first, second) => first.localeCompare(second))
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new ProjectRulesError(
        'RULES_DIRECTORY_MISSING',
        `The folder of the project rules ${rulesDirectory} does not exist`,
        { rulesDirectory }
      )
    }
    throw error
  }
}

function parseRule(filePath: string, source: string): TProjectRule {
  const frontMatter = FRONT_MATTER_PATTERN.exec(source)
  const body = frontMatter ? source.slice(frontMatter[0].length) : source
  const frontMatterData: unknown = frontMatter ? parse(frontMatter[1] ?? '') : {}
  const parsedFrontMatter = ruleFrontMatterSchema.safeParse(frontMatterData ?? {})
  if (!parsedFrontMatter.success) {
    throw new ProjectRulesError(
      'RULE_FRONT_MATTER_INVALID',
      `The front matter of the project rule ${filePath} must give paths as a list of strings`,
      { filePath }
    )
  }
  return {
    filePath,
    paths: parsedFrontMatter.data.paths ?? [],
    text: body.replaceAll('\r\n', '\n').trim()
  }
}

export async function readProjectRules(rulesDirectory: string): Promise<readonly TProjectRule[]> {
  const filePaths = await listRuleFiles(rulesDirectory)
  return Promise.all(
    filePaths.map(async (filePath) =>
      parseRule(filePath, await readFile(join(rulesDirectory, filePath), 'utf8'))
    )
  )
}
