import { globSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createVitest, type TestSpecification } from "vitest/node";

const isomorphicTestSuffix = ".isomorphic.test.ts";
const repositoryRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const kernelDirectory = fileURLToPath(new URL("../../", import.meta.url));
const smokeTestFile = fileURLToPath(
  new URL("./test-environment.isomorphic.test.ts", import.meta.url),
);

interface ITestRun {
  readonly file: string;
  readonly projectName: string;
  readonly inBrowser: boolean;
  readonly headless: boolean;
  readonly environment: string;
}

function normalizePath(path: string): string {
  return path.replaceAll("\\", "/").toLowerCase();
}

function isIsomorphicTestFile(file: string): boolean {
  return file.endsWith(isomorphicTestSuffix);
}

function listKernelTestFiles(): readonly string[] {
  return globSync("src/**/*.test.ts", { cwd: kernelDirectory }).map((file) =>
    normalizePath(join(kernelDirectory, file)),
  );
}

function toTestRun(specification: TestSpecification): ITestRun {
  const { project } = specification;
  return {
    file: normalizePath(specification.moduleId),
    projectName: project.name,
    inBrowser: project.isBrowserEnabled(),
    headless: project.config.browser.headless,
    environment: project.config.environment,
  };
}

async function collectKernelTestRuns(): Promise<readonly ITestRun[]> {
  const vitest = await createVitest(
    { root: repositoryRoot, run: true, watch: false, coverage: { enabled: false } },
    {},
    {},
  );
  try {
    const specifications = await vitest.globTestSpecifications();
    const kernelPrefix = normalizePath(kernelDirectory);
    return specifications
      .map(toTestRun)
      .filter((run) => run.file.startsWith(kernelPrefix));
  } finally {
    await vitest.close();
  }
}

describe("kernel test projects", () => {
  it("run the isomorphic smoke test in two separate projects", async () => {
    const runs = await collectKernelTestRuns();

    const smokeRuns = runs.filter((run) => run.file === normalizePath(smokeTestFile));

    expect(new Set(smokeRuns.map((run) => run.projectName)).size).toBe(2);
  }, 30_000);

  it("run the isomorphic smoke test once in Node", async () => {
    const runs = await collectKernelTestRuns();

    const nodeSmokeRuns = runs.filter(
      (run) => run.file === normalizePath(smokeTestFile) && !run.inBrowser,
    );

    expect(nodeSmokeRuns).toEqual([expect.objectContaining({ environment: "node" })]);
  }, 30_000);

  it("run the isomorphic smoke test once in a headless browser", async () => {
    const runs = await collectKernelTestRuns();

    const browserSmokeRuns = runs.filter(
      (run) => run.file === normalizePath(smokeTestFile) && run.inBrowser,
    );

    expect(browserSmokeRuns).toEqual([expect.objectContaining({ headless: true })]);
  }, 30_000);

  it("never run kernel tests outside the isomorphic selection in the browser", async () => {
    const runs = await collectKernelTestRuns();

    const browserRunsOutsideSelection = runs.filter(
      (run) => run.inBrowser && !isIsomorphicTestFile(run.file),
    );

    expect(browserRunsOutsideSelection).toEqual([]);
  }, 30_000);

  it("keep running every kernel test outside the isomorphic selection in Node", async () => {
    const expectedFiles = listKernelTestFiles().filter((file) => !isIsomorphicTestFile(file));
    const runs = await collectKernelTestRuns();

    const nodeFiles = new Set(runs.filter((run) => !run.inBrowser).map((run) => run.file));

    expect(expectedFiles.filter((file) => !nodeFiles.has(file))).toEqual([]);
    expect(expectedFiles).toContain(normalizePath(fileURLToPath(import.meta.url)));
  }, 30_000);
});
