import { assert, describe, expect, it } from "vitest";
import { isKernelError } from "../errors/errors.js";
import type { KernelError, TKernelErrorCode } from "../errors/errors.js";
import { resolveModuleOrder } from "./resolution.js";
import type { IResolvableModule } from "./resolution.js";

function moduleOf(moduleId: string, ...dependsOn: string[]): IResolvableModule {
  return { id: moduleId, dependsOn };
}

function idsOf(modules: readonly IResolvableModule[]): string[] {
  return modules.map((module) => module.id);
}

function captureError(action: () => unknown): unknown {
  try {
    action();
  } catch (error) {
    return error;
  }
  return undefined;
}

function expectKernelError<GCode extends TKernelErrorCode>(
  error: unknown,
  code: GCode,
): asserts error is KernelError<GCode> {
  expect(
    isKernelError(error, code),
    `expected a kernel error with code ${code}, got ${String(error)}`,
  ).toBe(true);
  assert(isKernelError(error, code));
}

function expectClosedPathAlongDependencies(
  modules: readonly IResolvableModule[],
  cyclePath: readonly string[],
): void {
  const dependenciesById = new Map(modules.map((module) => [module.id, module.dependsOn]));
  expect(cyclePath.length).toBeGreaterThan(2);
  expect(cyclePath.at(-1)).toBe(cyclePath[0]);
  for (let index = 0; index < cyclePath.length - 1; index += 1) {
    const from = cyclePath[index];
    const to = cyclePath[index + 1];
    assert(from !== undefined && to !== undefined);
    expect(dependenciesById.get(from)).toContain(to);
  }
}

function nodesOf(cyclePath: readonly string[]): string[] {
  return [...cyclePath.slice(0, -1)].sort();
}

describe("resolveModuleOrder", () => {
  describe("order", () => {
    it("returns an empty order for an empty list", () => {
      const order = resolveModuleOrder([]);

      expect(order).toEqual([]);
    });

    it("places every module of a chain after its dependency", () => {
      const modules = [moduleOf("c", "b"), moduleOf("b", "a"), moduleOf("a")];

      const order = resolveModuleOrder(modules);

      expect(idsOf(order)).toEqual(["a", "b", "c"]);
    });

    it("keeps a chain that is already in dependency order", () => {
      const modules = [moduleOf("a"), moduleOf("b", "a"), moduleOf("c", "b")];

      const order = resolveModuleOrder(modules);

      expect(idsOf(order)).toEqual(["a", "b", "c"]);
    });

    it("places the top of a diamond after both branches and the branches after the base", () => {
      const modules = [
        moduleOf("top", "left", "right"),
        moduleOf("right", "base"),
        moduleOf("left", "base"),
        moduleOf("base"),
      ];

      const order = resolveModuleOrder(modules);

      expect(idsOf(order)).toEqual(["base", "right", "left", "top"]);
    });

    it("keeps unrelated modules in the order they were passed in", () => {
      const modules = [moduleOf("c"), moduleOf("a"), moduleOf("b")];

      const order = resolveModuleOrder(modules);

      expect(idsOf(order)).toEqual(["c", "a", "b"]);
    });

    it("keeps an unrelated module after a module passed before it once that module's dependency is placed", () => {
      const modules = [moduleOf("x", "a"), moduleOf("a"), moduleOf("y")];

      const order = resolveModuleOrder(modules);

      expect(idsOf(order)).toEqual(["a", "x", "y"]);
    });

    it("places an unrelated module passed first before a dependent chain passed after it", () => {
      const modules = [moduleOf("solo"), moduleOf("b", "a"), moduleOf("a")];

      const order = resolveModuleOrder(modules);

      expect(idsOf(order)).toEqual(["solo", "a", "b"]);
    });

    it("returns the module objects that were passed in", () => {
      const base = moduleOf("base");
      const dependent = moduleOf("dependent", "base");

      const order = resolveModuleOrder([dependent, base]);

      expect(order[0]).toBe(base);
      expect(order[1]).toBe(dependent);
    });

    it("returns a frozen order", () => {
      const modules = [moduleOf("b", "a"), moduleOf("a")];

      const order = resolveModuleOrder(modules);

      expect(Object.isFrozen(order)).toBe(true);
    });

    it("produces the same order for the same input every time", () => {
      const createModules = (): IResolvableModule[] => [
        moduleOf("top", "left", "right"),
        moduleOf("solo"),
        moduleOf("right", "base"),
        moduleOf("left", "base"),
        moduleOf("base"),
      ];

      const first = resolveModuleOrder(createModules());
      const second = resolveModuleOrder(createModules());

      expect(idsOf(second)).toEqual(idsOf(first));
    });
  });

  describe("errors", () => {
    it("rejects a duplicate id with DUPLICATE_MODULE naming that id", () => {
      const modules = [moduleOf("users"), moduleOf("billing", "users"), moduleOf("users")];

      const error = captureError(() => resolveModuleOrder(modules));

      expectKernelError(error, "DUPLICATE_MODULE");
      expect(error.moduleId).toBe("users");
    });

    it("rejects a missing dependency with MISSING_DEPENDENCY listing the module and what is missing", () => {
      const modules = [moduleOf("billing", "users")];

      const error = captureError(() => resolveModuleOrder(modules));

      expectKernelError(error, "MISSING_DEPENDENCY");
      expect(error.details.missingDependencies).toEqual([
        { moduleId: "billing", dependencyId: "users" },
      ]);
    });

    it("lists every missing dependency of every module, not just the first one", () => {
      const modules = [
        moduleOf("users"),
        moduleOf("billing", "users", "payments", "currency"),
        moduleOf("shell", "menu"),
      ];

      const error = captureError(() => resolveModuleOrder(modules));

      expectKernelError(error, "MISSING_DEPENDENCY");
      expect(error.details.missingDependencies).toHaveLength(3);
      expect(error.details.missingDependencies).toEqual(
        expect.arrayContaining([
          { moduleId: "billing", dependencyId: "payments" },
          { moduleId: "billing", dependencyId: "currency" },
          { moduleId: "shell", dependencyId: "menu" },
        ]),
      );
    });

    it("rejects a cycle with DEPENDENCY_CYCLE and a closed path along the dependencies", () => {
      const modules = [moduleOf("a", "b"), moduleOf("b", "c"), moduleOf("c", "a")];

      const error = captureError(() => resolveModuleOrder(modules));

      expectKernelError(error, "DEPENDENCY_CYCLE");
      expectClosedPathAlongDependencies(modules, error.details.cyclePath);
      expect(nodesOf(error.details.cyclePath)).toEqual(["a", "b", "c"]);
    });

    it("reports only the modules of the cycle when other modules depend on it", () => {
      const modules = [
        moduleOf("root"),
        moduleOf("outside", "a"),
        moduleOf("a", "b", "root"),
        moduleOf("b", "c"),
        moduleOf("c", "a"),
      ];

      const error = captureError(() => resolveModuleOrder(modules));

      expectKernelError(error, "DEPENDENCY_CYCLE");
      expectClosedPathAlongDependencies(modules, error.details.cyclePath);
      expect(nodesOf(error.details.cyclePath)).toEqual(["a", "b", "c"]);
    });

    it("reports at least one of several cycles", () => {
      const modules = [
        moduleOf("a", "b"),
        moduleOf("b", "a"),
        moduleOf("c", "d"),
        moduleOf("d", "c"),
        moduleOf("e"),
      ];

      const error = captureError(() => resolveModuleOrder(modules));

      expectKernelError(error, "DEPENDENCY_CYCLE");
      expectClosedPathAlongDependencies(modules, error.details.cyclePath);
      expect([
        ["a", "b"],
        ["c", "d"],
      ]).toContainEqual(nodesOf(error.details.cyclePath));
    });
  });

  describe("load", () => {
    it("resolves a chain of 10,000 modules without a stack overflow", () => {
      const count = 10_000;
      const modules: IResolvableModule[] = [];
      for (let index = count - 1; index >= 0; index -= 1) {
        modules.push(index === 0 ? moduleOf("m0") : moduleOf(`m${index}`, `m${index - 1}`));
      }

      const order = resolveModuleOrder(modules);

      expect(idsOf(order)).toEqual(Array.from({ length: count }, (_, index) => `m${index}`));
    });
  });
});
