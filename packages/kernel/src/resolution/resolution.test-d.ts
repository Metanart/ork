import { describe, expectTypeOf, it } from "vitest";
import { resolveModuleOrder } from "./resolution.js";

interface ITestModule {
  readonly id: string;
  readonly dependsOn: readonly string[];
  readonly version: string;
}

describe("resolveModuleOrder types", () => {
  it("returns a read-only list of the module type that was passed in", () => {
    const modules: readonly ITestModule[] = [];

    const order = resolveModuleOrder(modules);

    expectTypeOf(order).toEqualTypeOf<readonly ITestModule[]>();
  });

  it("does not accept a module without dependsOn", () => {
    // @ts-expect-error
    resolveModuleOrder([{ id: "users" }]);
  });

  it("does not accept a module without an id", () => {
    // @ts-expect-error
    resolveModuleOrder([{ dependsOn: [] }]);
  });
});
