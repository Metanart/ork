import { createHash } from 'node:crypto'
import { globSync } from 'node:fs'
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, onTestFinished } from 'vitest'
import { createVitest, type TestSpecification } from 'vitest/node'

const isomorphicTestSuffix = '.isomorphic.test.ts'
const repositoryRoot = fileURLToPath(new URL('../../../../', import.meta.url))
const kernelDirectory = fileURLToPath(new URL('../../', import.meta.url))
const smokeTestFile = fileURLToPath(new URL('./test-runtime.isomorphic.test.ts', import.meta.url))
const integrationTestDirectory = fileURLToPath(new URL('../../test/integration/', import.meta.url))
const kernelTestFilePatterns = ['src/**/*.test.ts', 'test/integration/**/*.test.ts']
const browserProjectName = 'kernel-browser'
const repositoryConfigurationPatterns = [
  'package.json',
  'vitest.config.ts',
  'packages/*/package.json',
  'packages/*/vitest.config.ts',
  'packages/*/vitest.browser.config.ts'
]
const seededDependencyMetadata = JSON.stringify({
  hash: 'built-by-an-earlier-run',
  configHash: 'built-by-an-earlier-run',
  lockfileHash: 'built-by-an-earlier-run',
  browserHash: 'built-by-an-earlier-run',
  optimized: {},
  chunks: {}
})

interface ITestRun {
  readonly file: string
  readonly projectName: string
  readonly inBrowser: boolean
  readonly headless: boolean
  readonly runtime: string
  readonly isServerListening: boolean
}

function normalizePath(path: string): string {
  return path.replaceAll('\\', '/').toLowerCase()
}

function isIsomorphicTestFile(file: string): boolean {
  return file.endsWith(isomorphicTestSuffix)
}

function isIntegrationTestFile(file: string): boolean {
  return file.startsWith(normalizePath(integrationTestDirectory))
}

function listKernelTestFiles(): readonly string[] {
  return globSync(kernelTestFilePatterns, { cwd: kernelDirectory }).map((file) =>
    normalizePath(join(kernelDirectory, file))
  )
}

function toTestRun(specification: TestSpecification): ITestRun {
  const { project } = specification
  return {
    file: normalizePath(specification.moduleId),
    projectName: project.name,
    inBrowser: project.isBrowserEnabled(),
    headless: project.config.browser.headless,
    runtime: project.config.environment,
    isServerListening: project.vite.httpServer?.listening === true
  }
}

async function createRepositoryCopy(): Promise<string> {
  const copyDirectory = await mkdtemp(join(tmpdir(), 'ork-kernel-test-projects-'))
  const nodeModulesLink = join(copyDirectory, 'node_modules')
  onTestFinished(async () => {
    await rm(nodeModulesLink, { force: true })
    await rm(copyDirectory, { recursive: true, force: true })
  })
  await symlink(join(repositoryRoot, 'node_modules'), nodeModulesLink, 'junction')
  for (const file of globSync(repositoryConfigurationPatterns, { cwd: repositoryRoot })) {
    await mkdir(dirname(join(copyDirectory, file)), { recursive: true })
    await copyFile(join(repositoryRoot, file), join(copyDirectory, file))
  }
  return copyDirectory
}

function resolveDependencyCacheDirectory(copyDirectory: string): string {
  return join(copyDirectory, 'packages', 'kernel', 'node_modules', '.vite')
}

function resolveOptimizedDependencyDirectory(copyDirectory: string): string {
  const projectHash = createHash('sha1').update(browserProjectName).digest('hex')
  return join(resolveDependencyCacheDirectory(copyDirectory), 'vitest', projectHash, 'deps')
}

async function seedOptimizedDependencies(copyDirectory: string): Promise<void> {
  const optimizedDependencyDirectory = resolveOptimizedDependencyDirectory(copyDirectory)
  await mkdir(optimizedDependencyDirectory, { recursive: true })
  await writeFile(join(optimizedDependencyDirectory, '_metadata.json'), seededDependencyMetadata)
}

async function listDependencyCacheEntries(copyDirectory: string): Promise<readonly string[]> {
  const entries = await readdir(resolveDependencyCacheDirectory(copyDirectory), { recursive: true })
  return entries.map(normalizePath).sort()
}

async function collectKernelTestRuns(root: string = repositoryRoot): Promise<readonly ITestRun[]> {
  const vitest = await createVitest(
    { root, run: true, watch: false, coverage: { enabled: false } },
    {},
    {}
  )
  try {
    const specifications = await vitest.globTestSpecifications()
    const kernelPrefix = normalizePath(kernelDirectory)
    return specifications.map(toTestRun).filter((run) => run.file.startsWith(kernelPrefix))
  } finally {
    await vitest.close()
  }
}

describe('kernel test projects', () => {
  it('run the isomorphic smoke test in two separate projects', async () => {
    const runs = await collectKernelTestRuns()

    const smokeRuns = runs.filter((run) => run.file === normalizePath(smokeTestFile))

    expect(new Set(smokeRuns.map((run) => run.projectName)).size).toBe(2)
  }, 30_000)

  it('run the isomorphic smoke test once in Node', async () => {
    const runs = await collectKernelTestRuns()

    const nodeSmokeRuns = runs.filter(
      (run) => run.file === normalizePath(smokeTestFile) && !run.inBrowser
    )

    expect(nodeSmokeRuns).toEqual([expect.objectContaining({ runtime: 'node' })])
  }, 30_000)

  it('run the isomorphic smoke test once in a headless browser', async () => {
    const runs = await collectKernelTestRuns()

    const browserSmokeRuns = runs.filter(
      (run) => run.file === normalizePath(smokeTestFile) && run.inBrowser
    )

    expect(browserSmokeRuns).toEqual([expect.objectContaining({ headless: true })])
  }, 30_000)

  it('never run kernel tests outside the isomorphic selection in the browser', async () => {
    const runs = await collectKernelTestRuns()

    const browserRunsOutsideSelection = runs.filter(
      (run) => run.inBrowser && !isIsomorphicTestFile(run.file)
    )

    expect(browserRunsOutsideSelection).toEqual([])
  }, 30_000)

  it('keep running every kernel test outside the isomorphic selection in Node', async () => {
    const expectedFiles = listKernelTestFiles().filter((file) => !isIsomorphicTestFile(file))
    const runs = await collectKernelTestRuns()

    const nodeFiles = new Set(runs.filter((run) => !run.inBrowser).map((run) => run.file))

    expect(expectedFiles.filter((file) => !nodeFiles.has(file))).toEqual([])
    expect(expectedFiles).toContain(normalizePath(fileURLToPath(import.meta.url)))
  }, 30_000)

  it('run every isomorphic kernel test once in Node', async () => {
    const isomorphicFiles = listKernelTestFiles().filter(isIsomorphicTestFile)
    const runs = await collectKernelTestRuns()

    const nodeRuntimesByFile = isomorphicFiles.map((file) => ({
      file,
      runtimes: runs.filter((run) => run.file === file && !run.inBrowser).map((run) => run.runtime)
    }))

    expect(nodeRuntimesByFile).toEqual(
      isomorphicFiles.map((file) => ({ file, runtimes: ['node'] }))
    )
    expect(isomorphicFiles.some(isIntegrationTestFile)).toBe(true)
  }, 30_000)

  it('run every isomorphic kernel test once in a headless browser', async () => {
    const isomorphicFiles = listKernelTestFiles().filter(isIsomorphicTestFile)
    const runs = await collectKernelTestRuns()

    const browserHeadlessFlagsByFile = isomorphicFiles.map((file) => ({
      file,
      headlessFlags: runs
        .filter((run) => run.file === file && run.inBrowser)
        .map((run) => run.headless)
    }))

    expect(browserHeadlessFlagsByFile).toEqual(
      isomorphicFiles.map((file) => ({ file, headlessFlags: [true] }))
    )
    expect(isomorphicFiles.some(isIntegrationTestFile)).toBe(true)
  }, 30_000)
})

describe('collectKernelTestRuns', () => {
  it('keeps the optimized dependencies an earlier run built for the browser project', async () => {
    const copyDirectory = await createRepositoryCopy()
    await seedOptimizedDependencies(copyDirectory)

    await collectKernelTestRuns(copyDirectory)

    const metadataFile = join(resolveOptimizedDependencyDirectory(copyDirectory), '_metadata.json')
    await expect(readFile(metadataFile, 'utf8')).resolves.toBe(seededDependencyMetadata)
  }, 30_000)

  it('adds nothing to the dependency cache of the test projects', async () => {
    const copyDirectory = await createRepositoryCopy()
    await seedOptimizedDependencies(copyDirectory)
    const entriesBefore = await listDependencyCacheEntries(copyDirectory)

    await collectKernelTestRuns(copyDirectory)

    expect(await listDependencyCacheEntries(copyDirectory)).toEqual(entriesBefore)
  }, 30_000)

  it('starts no listening server for any test project', async () => {
    const runs = await collectKernelTestRuns()

    const runsWithListeningServer = runs.filter((run) => run.isServerListening)

    expect(runsWithListeningServer).toEqual([])
  }, 30_000)
})
