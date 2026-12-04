import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

import { checkAutoMerge } from './check-auto-merge.mjs'

type TChangedFile =
  | { status: 'added' | 'modified' | 'deleted'; path: string }
  | { status: 'renamed'; path: string; previousPath: string }

interface IBrokenCondition {
  code: string
  files: string[]
}

interface ICheckResult {
  passed: boolean
  brokenConditions: IBrokenCondition[]
}

const autoMergeLabels = ['delivery:auto-merge', 'kind:tech']

function check(labels: readonly string[], changedFiles: readonly TChangedFile[]): ICheckResult {
  return checkAutoMerge({ labels, changedFiles }) as ICheckResult
}

function filesByCode(result: ICheckResult): Record<string, string[]> {
  return Object.fromEntries(
    result.brokenConditions.map((brokenCondition) => [
      brokenCondition.code,
      [...brokenCondition.files].sort()
    ])
  )
}

function modified(path: string): TChangedFile {
  return { status: 'modified', path }
}

function added(path: string): TChangedFile {
  return { status: 'added', path }
}

function deleted(path: string): TChangedFile {
  return { status: 'deleted', path }
}

function renamed(previousPath: string, path: string): TChangedFile {
  return { status: 'renamed', previousPath, path }
}

const runThirtyDiff: readonly TChangedFile[] = [
  modified('.changeset/accept-module-source.md'),
  modified('.changeset/add-host-api.md'),
  modified('.changeset/check-module-definitions-at-start.md'),
  modified('.changeset/export-module-context-field-types.md'),
  modified('.changeset/unsubscribe-handlers-on-start-rollback.md'),
  modified('.claude/rules/typescript.md'),
  modified('docs/decisions/0001-microkernel.md'),
  modified('docs/decisions/0004-own-transport-agnostic-api.md'),
  modified('docs/decisions/0007-runtime-agnostic-kernel.md'),
  modified('docs/decisions/0008-module-owns-its-tables.md'),
  modified('docs/decisions/0011-typescript-7-and-vitest-5.md'),
  modified('docs/epics/kernel.md'),
  modified('eslint.config.mjs'),
  modified('package.json'),
  modified('packages/browser-testing/package.json'),
  modified('packages/browser-testing/tsconfig.build.json'),
  modified('packages/browser-testing/tsconfig.json'),
  modified('packages/database/package.json'),
  modified('packages/design-system/package.json'),
  modified('packages/design-system/tsconfig.json'),
  modified('packages/eslint-config/package.json'),
  modified('packages/eslint-config/simpleImportSortConfig.mjs'),
  modified('packages/kernel/README.md'),
  modified('packages/kernel/package.json'),
  modified('packages/kernel/src/index.test-d.ts'),
  modified('packages/kernel/src/index.test.ts'),
  modified('packages/kernel/tsconfig.build.json'),
  modified('packages/kernel/tsconfig.json'),
  modified('packages/tsconfig/package.json'),
  modified('pnpm-lock.yaml')
]

describe('checkAutoMerge', () => {
  it('passes a pull request without labels whatever the diff', () => {
    const result = check(
      [],
      [
        modified('packages/kernel/src/kernel/kernel.ts'),
        deleted('packages/kernel/src/kernel/kernel.test.ts'),
        added('packages/kernel/tsconfig.build.json')
      ]
    )

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('passes a pull request with no labels whatever the diff', () => {
    const result = check([], [modified('packages/kernel/src/kernel/kernel.ts')])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('passes a pull request with another delivery label whatever the diff', () => {
    const result = check(
      ['delivery:pr-review', 'kind:tech'],
      [
        modified('packages/kernel/src/kernel/kernel.ts'),
        modified('packages/kernel/src/kernel/kernel.test.ts')
      ]
    )

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it.each(['delivery:pr-review', 'delivery:manual'])(
    'passes a pull request with delivery:auto-merge and %s whatever the diff',
    (stricterLabel) => {
      const result = check(
        ['delivery:auto-merge', stricterLabel, 'kind:tech'],
        [modified('packages/kernel/src/kernel/kernel.ts')]
      )

      expect(result).toEqual({ passed: true, brokenConditions: [] })
    }
  )

  it('passes an added test file next to the code', () => {
    const result = check(autoMergeLabels, [added('packages/kernel/src/a/a.test.ts')])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('passes an added file under the test directory of a package', () => {
    const result = check(autoMergeLabels, [added('packages/kernel/test/fixtures/x.ts')])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('passes added type tests and component tests', () => {
    const result = check(autoMergeLabels, [
      added('packages/kernel/src/a/a.test-d.ts'),
      added('packages/design-system/src/button/button.test.tsx')
    ])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('passes a modified package README and an added guide', () => {
    const result = check(autoMergeLabels, [
      modified('packages/kernel/README.md'),
      added('docs/guide.md')
    ])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('passes a modified README together with an added changeset', () => {
    const result = check(autoMergeLabels, [
      modified('packages/kernel/README.md'),
      added('.changeset/x.md')
    ])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('fails a modified source file with not-tests-or-docs and names it', () => {
    const result = check(autoMergeLabels, [modified('packages/kernel/src/kernel/kernel.ts')])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'not-tests-or-docs': ['packages/kernel/src/kernel/kernel.ts']
    })
  })

  it('fails an added source file that is not a test with not-tests-or-docs', () => {
    const result = check(autoMergeLabels, [added('packages/kernel/src/a/a.ts')])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({ 'not-tests-or-docs': ['packages/kernel/src/a/a.ts'] })
  })

  it.each([
    modified('CLAUDE.md'),
    modified('docs/project/intent.md'),
    modified('docs/project/delivery-policy.md'),
    modified('.claude/rules/naming.md'),
    modified('.github/PULL_REQUEST_TEMPLATE/docs.md'),
    added('docs/decisions/0023-x.md')
  ])('fails the excluded document $path with not-tests-or-docs', (changedFile) => {
    const result = check(autoMergeLabels, [changedFile])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({ 'not-tests-or-docs': [changedFile.path] })
  })

  it('fails a modified CLAUDE.md in a package with not-tests-or-docs', () => {
    const result = check(autoMergeLabels, [modified('packages/kernel/CLAUDE.md')])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({ 'not-tests-or-docs': ['packages/kernel/CLAUDE.md'] })
  })

  it('passes an added test file under the test directory of a package', () => {
    const result = check(autoMergeLabels, [added('packages/kernel/test/integration/x.test.ts')])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it.each([
    added('scripts/test/x.mjs'),
    added('test/setup.ts'),
    added('packages/kernel/src/test/helper.ts')
  ])(
    'fails the added file $path under a test directory outside the root of a package with not-tests-or-docs',
    (changedFile) => {
      const result = check(autoMergeLabels, [changedFile])

      expect(result.passed).toBe(false)
      expect(filesByCode(result)).toEqual({ 'not-tests-or-docs': [changedFile.path] })
    }
  )

  it('fails a modified source file with a space and non-ASCII letters in its path with not-tests-or-docs', () => {
    const result = check(autoMergeLabels, [modified('packages/kernel/src/ä b.ts')])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({ 'not-tests-or-docs': ['packages/kernel/src/ä b.ts'] })
  })

  it('passes an added test file with a space and non-ASCII letters in its path', () => {
    const result = check(autoMergeLabels, [added('packages/kernel/src/ä b.test.ts')])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('fails a renamed source file with not-tests-or-docs and names its previous path', () => {
    const result = check(autoMergeLabels, [
      renamed('packages/kernel/src/a/a.ts', 'packages/kernel/src/b/b.ts')
    ])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({ 'not-tests-or-docs': ['packages/kernel/src/a/a.ts'] })
  })

  it('fails a source file renamed to a document with not-tests-or-docs and names its previous path', () => {
    const result = check(autoMergeLabels, [
      renamed('packages/kernel/src/kernel/kernel.ts', 'docs/kernel.md')
    ])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'not-tests-or-docs': ['packages/kernel/src/kernel/kernel.ts']
    })
  })

  it.each([
    ['docs/guide.md', 'CLAUDE.md'],
    ['docs/guide.md', 'packages/kernel/CLAUDE.md'],
    ['packages/kernel/README.md', 'packages/kernel/src/x.ts'],
    ['docs/guide.md', '.claude/rules/naming.md'],
    ['docs/guide.md', 'docs/decisions/0023-x.md']
  ])(
    'fails the document %s renamed to %s with not-tests-or-docs and names its previous path',
    (previousPath, path) => {
      const result = check(autoMergeLabels, [renamed(previousPath, path)])

      expect(result.passed).toBe(false)
      expect(filesByCode(result)).toEqual({ 'not-tests-or-docs': [previousPath] })
    }
  )

  it('passes a document renamed to another document', () => {
    const result = check(autoMergeLabels, [renamed('docs/guide.md', 'docs/guides/kernel.md')])

    expect(result).toEqual({ passed: true, brokenConditions: [] })
  })

  it('fails a modified existing test file with existing-test-changed and names it', () => {
    const result = check(autoMergeLabels, [modified('packages/kernel/src/kernel/kernel.test.ts')])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'existing-test-changed': ['packages/kernel/src/kernel/kernel.test.ts']
    })
  })

  it('fails a renamed existing test file with existing-test-changed and names its previous path', () => {
    const result = check(autoMergeLabels, [
      renamed('packages/kernel/src/a/a.test.ts', 'packages/kernel/src/b/b.test.ts')
    ])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'existing-test-changed': ['packages/kernel/src/a/a.test.ts']
    })
  })

  it('fails a deleted existing test file with existing-test-changed and names it', () => {
    const result = check(autoMergeLabels, [deleted('packages/kernel/src/kernel/kernel.test-d.ts')])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'existing-test-changed': ['packages/kernel/src/kernel/kernel.test-d.ts']
    })
  })

  it('fails a modified existing file under the test directory of a package with existing-test-changed', () => {
    const result = check(autoMergeLabels, [
      modified('packages/kernel/test/fixtures/kernel-fixture.ts')
    ])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'existing-test-changed': ['packages/kernel/test/fixtures/kernel-fixture.ts']
    })
  })

  it('reports both codes and each file once under the one code it breaks', () => {
    const result = check(autoMergeLabels, [
      modified('packages/kernel/src/kernel/kernel.ts'),
      added('packages/kernel/src/a/a.test.ts'),
      modified('packages/kernel/src/kernel/kernel.test.ts'),
      modified('packages/kernel/package.json'),
      deleted('packages/kernel/src/index.test-d.ts'),
      modified('packages/kernel/README.md')
    ])

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'existing-test-changed': [
        'packages/kernel/src/index.test-d.ts',
        'packages/kernel/src/kernel/kernel.test.ts'
      ],
      'not-tests-or-docs': ['packages/kernel/package.json', 'packages/kernel/src/kernel/kernel.ts']
    })
  })

  it('fails the diff of run #30 on both conditions', () => {
    const result = check(autoMergeLabels, runThirtyDiff)

    expect(result.passed).toBe(false)
    expect(filesByCode(result)).toEqual({
      'existing-test-changed': [
        'packages/kernel/src/index.test-d.ts',
        'packages/kernel/src/index.test.ts'
      ],
      'not-tests-or-docs': [
        '.claude/rules/typescript.md',
        'docs/decisions/0001-microkernel.md',
        'docs/decisions/0004-own-transport-agnostic-api.md',
        'docs/decisions/0007-runtime-agnostic-kernel.md',
        'docs/decisions/0008-module-owns-its-tables.md',
        'docs/decisions/0011-typescript-7-and-vitest-5.md',
        'eslint.config.mjs',
        'package.json',
        'packages/browser-testing/package.json',
        'packages/browser-testing/tsconfig.build.json',
        'packages/browser-testing/tsconfig.json',
        'packages/database/package.json',
        'packages/design-system/package.json',
        'packages/design-system/tsconfig.json',
        'packages/eslint-config/package.json',
        'packages/eslint-config/simpleImportSortConfig.mjs',
        'packages/kernel/package.json',
        'packages/kernel/tsconfig.build.json',
        'packages/kernel/tsconfig.json',
        'packages/tsconfig/package.json',
        'pnpm-lock.yaml'
      ]
    })
  })
})

const scriptPath = fileURLToPath(new URL('./check-auto-merge.mjs', import.meta.url))

interface IRepository {
  directory: string
  env: NodeJS.ProcessEnv
}

const repositoryRoots: string[] = []

afterEach(() => {
  for (const root of repositoryRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

function createRepository(): IRepository {
  const root = mkdtempSync(join(tmpdir(), 'ork-check-auto-merge-'))
  repositoryRoots.push(root)
  const directory = join(root, 'repository')
  mkdirSync(directory)
  const globalConfigPath = join(root, 'gitconfig')
  writeFileSync(globalConfigPath, '')
  const inheritedEnv = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))
  )
  const env: NodeJS.ProcessEnv = {
    ...inheritedEnv,
    GIT_CONFIG_GLOBAL: globalConfigPath,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com'
  }
  const repository = { directory, env }
  git(repository, ['init', '--quiet'])
  return repository
}

function git(repository: IRepository, args: readonly string[], input?: string): string {
  const result = spawnSync('git', args, {
    cwd: repository.directory,
    env: repository.env,
    encoding: 'utf8',
    input
  })
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`)
  }
  return result.stdout.trim()
}

function writeRepositoryFile(repository: IRepository, path: string, content: string): void {
  const filePath = join(repository.directory, path)
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, content)
}

function commitAll(repository: IRepository, message: string): string {
  git(repository, ['add', '--all'])
  git(repository, ['commit', '--quiet', '--message', message])
  return git(repository, ['rev-parse', 'HEAD'])
}

function commitBase(repository: IRepository): string {
  writeRepositoryFile(repository, 'packages/kernel/README.md', '# Kernel\n')
  writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 1\n')
  writeRepositoryFile(
    repository,
    'packages/kernel/src/kernel/kernel.test.ts',
    'export const kernelTest = 1\n'
  )
  writeRepositoryFile(
    repository,
    'packages/kernel/src/a/a.test.ts',
    'export const renamedTest = "a test that keeps its content"\n'
  )
  return commitAll(repository, 'base')
}

interface ICheckRun {
  status: number | null
  output: string
}

function runCommand(
  repository: IRepository,
  args: readonly string[],
  prLabels: string | undefined
): ICheckRun {
  const env: NodeJS.ProcessEnv = Object.fromEntries(
    Object.entries(repository.env).filter(([name]) => name !== 'PR_LABELS')
  )
  if (prLabels !== undefined) {
    env.PR_LABELS = prLabels
  }
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repository.directory,
    env,
    encoding: 'utf8'
  })
  return { status: result.status, output: `${result.stdout}${result.stderr}` }
}

function runCheck(
  repository: IRepository,
  labels: readonly string[],
  baseSha: string,
  headSha: string
): ICheckRun {
  return runCommand(repository, [baseSha, headSha], JSON.stringify(labels))
}

const brokenConditionCodes = ['not-tests-or-docs', 'existing-test-changed']

function codePrintedBefore(output: string, file: string): string | undefined {
  const fileIndex = output.indexOf(file)
  const codeIndexes = brokenConditionCodes
    .map((code) => ({ code, index: output.lastIndexOf(code, fileIndex) }))
    .filter(({ index }) => index !== -1)
    .sort((first, second) => second.index - first.index)
  return codeIndexes[0]?.code
}

function commitDocsHead(repository: IRepository): { baseSha: string; headSha: string } {
  const baseSha = commitBase(repository)
  writeRepositoryFile(repository, 'docs/guide.md', '# Guide\n')
  const headSha = commitAll(repository, 'docs')
  return { baseSha, headSha }
}

describe('check-auto-merge command', () => {
  it('exits with success when the check passes', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/README.md', '# Kernel\n\nMore.\n')
    writeRepositoryFile(repository, 'docs/guide.md', '# Guide\n')
    const headSha = commitAll(repository, 'docs')

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).toBe(0)
  })

  it('exits with success without the auto-merge label whatever the diff', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 2\n')
    const headSha = commitAll(repository, 'source')

    const run = runCheck(repository, ['delivery:pr-review'], baseSha, headSha)

    expect(run.status).toBe(0)
  })

  it('exits with failure and names each broken condition with its files', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 2\n')
    writeRepositoryFile(repository, 'packages/kernel/src/b/b.ts', 'export const b = 1\n')
    rmSync(join(repository.directory, 'packages/kernel/src/kernel/kernel.test.ts'))
    writeRepositoryFile(
      repository,
      'packages/kernel/src/a/a.test.ts',
      'export const changedTest = "a test with other content"\n'
    )
    const headSha = commitAll(repository, 'source and test')
    const filesWithCodes = [
      ['packages/kernel/src/kernel/kernel.ts', 'not-tests-or-docs'],
      ['packages/kernel/src/b/b.ts', 'not-tests-or-docs'],
      ['packages/kernel/src/kernel/kernel.test.ts', 'existing-test-changed'],
      ['packages/kernel/src/a/a.test.ts', 'existing-test-changed']
    ]

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    for (const code of brokenConditionCodes) {
      expect(run.output.split(code)).toHaveLength(2)
    }
    for (const [file, code] of filesWithCodes) {
      expect(run.output.split(file)).toHaveLength(2)
      expect({ file, code: codePrintedBefore(run.output, file) }).toEqual({ file, code })
    }
  })

  it('exits with failure for a renamed existing test and names its previous path', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    git(repository, ['mv', 'packages/kernel/src/a/a.test.ts', 'packages/kernel/src/a/b.test.ts'])
    const headSha = commitAll(repository, 'rename')

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('existing-test-changed')
    expect(run.output).toContain('packages/kernel/src/a/a.test.ts')
  })

  it('exits with failure for a test file whose type changed and names it under existing-test-changed only', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    const linkTarget = git(repository, ['hash-object', '-w', '--stdin'], 'kernel.ts')
    git(repository, [
      'update-index',
      '--cacheinfo',
      `120000,${linkTarget},packages/kernel/src/kernel/kernel.test.ts`
    ])
    git(repository, ['commit', '--quiet', '--message', 'type change'])
    const headSha = git(repository, ['rev-parse', 'HEAD'])
    expect(git(repository, ['diff', '--name-status', baseSha, headSha])).toBe(
      'T\tpackages/kernel/src/kernel/kernel.test.ts'
    )

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('existing-test-changed')
    expect(run.output).toContain('packages/kernel/src/kernel/kernel.test.ts')
    expect(run.output).not.toContain('not-tests-or-docs')
  })

  it('does not report a test file copied to a new test path and names only its changed source', () => {
    const repository = createRepository()
    const sourceContent = Array.from(
      { length: 10 },
      (_, index) => `export const line${index} = ${index}\n`
    ).join('')
    writeRepositoryFile(repository, 'packages/kernel/src/c/c.test.ts', sourceContent)
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/src/d/d.test.ts', sourceContent)
    writeRepositoryFile(
      repository,
      'packages/kernel/src/c/c.test.ts',
      `${sourceContent}export const extra = 1\n`
    )
    const headSha = commitAll(repository, 'copy a test')
    expect(
      git(repository, [
        'diff',
        '--name-status',
        '--find-renames',
        '--find-copies',
        `${baseSha}...${headSha}`,
        '--'
      ])
    ).toMatch(
      /^C\d*\tpackages\/kernel\/src\/c\/c\.test\.ts\tpackages\/kernel\/src\/d\/d\.test\.ts$/m
    )

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('existing-test-changed')
    expect(run.output.split('packages/kernel/src/c/c.test.ts')).toHaveLength(2)
    expect(run.output).not.toContain('packages/kernel/src/d/d.test.ts')
    expect(run.output).not.toContain('not-tests-or-docs')
  })

  it('exits with failure for a document renamed to an instructions file and names its previous path', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    git(repository, ['mv', 'packages/kernel/README.md', 'packages/kernel/CLAUDE.md'])
    const headSha = commitAll(repository, 'rename a document')
    expect(
      git(repository, [
        'diff',
        '--name-status',
        '--find-renames',
        '--find-copies',
        `${baseSha}...${headSha}`,
        '--'
      ])
    ).toMatch(/^R\d*\tpackages\/kernel\/README\.md\tpackages\/kernel\/CLAUDE\.md$/)

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('not-tests-or-docs')
    expect(run.output).toContain('packages/kernel/README.md')
  })

  it('exits with failure for a source file copied to a new source path and names the new path', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    git(repository, ['config', 'diff.renames', 'copies'])
    writeRepositoryFile(repository, 'packages/kernel/src/copy/copy.ts', 'export const a = 1\n')
    writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 2\n')
    const headSha = commitAll(repository, 'copy a source file')
    expect(git(repository, ['diff', '--name-status', baseSha, headSha])).toMatch(
      /^C\d*\tpackages\/kernel\/src\/kernel\/kernel\.ts\tpackages\/kernel\/src\/copy\/copy\.ts$/m
    )

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('not-tests-or-docs')
    expect(run.output).toContain('packages/kernel/src/copy/copy.ts')
  })

  it('exits with failure for a modified source file with a space and non-ASCII letters in its path and names its real path', () => {
    const repository = createRepository()
    writeRepositoryFile(repository, 'packages/kernel/src/ä b.ts', 'export const a = 1\n')
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/src/ä b.ts', 'export const a = 2\n')
    const headSha = commitAll(repository, 'unusual source path')
    expect(git(repository, ['diff', '--name-status', baseSha, headSha])).toContain('"')

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('not-tests-or-docs')
    expect(run.output).toContain('packages/kernel/src/ä b.ts')
  })

  it('exits with success for an added test file with a space and non-ASCII letters in its path', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/src/ä b.test.ts', 'export const a = 1\n')
    const headSha = commitAll(repository, 'unusual test path')
    expect(git(repository, ['diff', '--name-status', baseSha, headSha])).toContain('"')

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).toBe(0)
  })

  it('checks the diff of the head against its merge base with the base', () => {
    const repository = createRepository()
    const forkSha = commitBase(repository)
    writeRepositoryFile(repository, 'docs/guide.md', '# Guide\n')
    const headSha = commitAll(repository, 'docs')
    git(repository, ['checkout', '--quiet', forkSha])
    writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 3\n')
    const baseSha = commitAll(repository, 'base moves on')

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).toBe(0)
  })

  it('checks the diff up to the given head when another commit is checked out', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 2\n')
    const headSha = commitAll(repository, 'source')
    git(repository, ['checkout', '--quiet', baseSha])

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('not-tests-or-docs')
    expect(run.output).toContain('packages/kernel/src/kernel/kernel.ts')
  })

  it('ignores the changes of a checked-out commit that is not the given head', () => {
    const repository = createRepository()
    const { baseSha, headSha } = commitDocsHead(repository)
    git(repository, ['checkout', '--quiet', baseSha])
    writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 2\n')
    commitAll(repository, 'source on another commit')

    const run = runCheck(repository, autoMergeLabels, baseSha, headSha)

    expect(run.status).toBe(0)
  })

  it('exits with success when PR_LABELS is an empty array', () => {
    const repository = createRepository()
    const baseSha = commitBase(repository)
    writeRepositoryFile(repository, 'packages/kernel/src/kernel/kernel.ts', 'export const a = 2\n')
    const headSha = commitAll(repository, 'source')

    const run = runCommand(repository, [baseSha, headSha], '[]')

    expect(run.status).toBe(0)
  })

  it('fails with invalid-input when PR_LABELS is missing', () => {
    const repository = createRepository()
    const { baseSha, headSha } = commitDocsHead(repository)

    const run = runCommand(repository, [baseSha, headSha], undefined)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('invalid-input')
  })

  it.each([
    '',
    'delivery:pr-review',
    '"delivery:pr-review"',
    '{"0":"delivery:pr-review"}',
    'null',
    '["delivery:pr-review",1]',
    '["delivery:auto-merge",null]',
    '[["delivery:pr-review"]]'
  ])('fails with invalid-input when PR_LABELS is %j', (prLabels) => {
    const repository = createRepository()
    const { baseSha, headSha } = commitDocsHead(repository)

    const run = runCommand(repository, [baseSha, headSha], prLabels)

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('invalid-input')
  })

  it.each([
    { missing: 'both SHAs', args: (): string[] => [] },
    { missing: 'the head SHA', args: (baseSha: string): string[] => [baseSha] },
    {
      missing: 'the base SHA as an empty argument',
      args: (_baseSha: string, headSha: string): string[] => ['', headSha]
    },
    {
      missing: 'the head SHA as an empty argument',
      args: (baseSha: string): string[] => [baseSha, '']
    }
  ])('fails with invalid-input without $missing whatever the labels say', ({ args }) => {
    const repository = createRepository()
    const { baseSha, headSha } = commitDocsHead(repository)

    const run = runCommand(
      repository,
      args(baseSha, headSha),
      JSON.stringify(['delivery:pr-review'])
    )

    expect(run.status).not.toBe(0)
    expect(run.output).toContain('invalid-input')
  })
})
