import { describe, expectTypeOf, it } from "vitest";
import type { TKernelState } from "../kernel-state/kernel-state.js";
import type { IModuleContext } from "../module-context/module-context.js";
import { defineModule } from "../module-definition/module-definition.js";
import { createKernel } from "./kernel.js";
import type { IKernel, IKernelOptions } from "./kernel.js";

interface IServerContext {
  readonly http: { readonly route: (path: string) => void };
}

describe("createKernel types", () => {
  it("takes the kernel options and returns a kernel", () => {
    expectTypeOf(createKernel).parameters.toEqualTypeOf<[IKernelOptions]>();
    expectTypeOf(createKernel).returns.toEqualTypeOf<IKernel>();
  });

  it("reads the kernel state", () => {
    expectTypeOf<IKernel["getState"]>().returns.toEqualTypeOf<TKernelState>();
  });

  it("starts and stops the kernel asynchronously", () => {
    expectTypeOf<IKernel["start"]>().returns.toEqualTypeOf<Promise<void>>();
    expectTypeOf<IKernel["stop"]>().returns.toEqualTypeOf<Promise<void>>();
  });

  it("passes the base module context to the hooks of its modules", () => {
    expectTypeOf<IKernelOptions["modules"][number]["register"]>()
      .parameter(0)
      .toEqualTypeOf<IModuleContext>();
  });

  it("accepts a module whose hooks use the base module context", () => {
    const definition = defineModule<IModuleContext>({
      id: "users",
      version: "1.0.0",
      dependsOn: [],
      register: (context) => {
        context.logger.info("registered");
      },
    });

    createKernel({ modules: [definition] });
  });

  it("accepts a module whose hooks do not use the module context", () => {
    const definition = defineModule({
      id: "users",
      version: "1.0.0",
      dependsOn: [],
      register: () => {},
    });

    createKernel({ modules: [definition] });
  });

  it("does not accept a module whose hooks need fields of an environment", () => {
    const definition = defineModule<IModuleContext & IServerContext>({
      id: "users",
      version: "1.0.0",
      dependsOn: [],
      register: (context) => {
        context.http.route("/users");
      },
    });

    // @ts-expect-error
    createKernel({ modules: [definition] });
  });

  it("does not allow the kernel to be changed", () => {
    const kernel = createKernel({ modules: [] });

    // @ts-expect-error
    kernel.start = async () => {};
  });
});
