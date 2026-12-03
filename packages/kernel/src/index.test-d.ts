import { describe, expectTypeOf, it } from "vitest";
import * as kernel from "./index.js";

interface IUsersService {
  readonly findName: (userId: string) => string;
}

describe("@ork/kernel entry point types", () => {
  it("exposes the entry point as an object type", () => {
    expectTypeOf(kernel).toBeObject();
  });

  it("exports the service key type", () => {
    expectTypeOf(kernel.createServiceKey<IUsersService>).returns.toEqualTypeOf<
      kernel.IServiceKey<IUsersService>
    >();
  });

  it("exports the extension point key type", () => {
    expectTypeOf(kernel.createExtensionPointKey<IUsersService>).returns.toEqualTypeOf<
      kernel.IExtensionPointKey<IUsersService>
    >();
  });

  it("exports the event key type", () => {
    expectTypeOf(kernel.createEventKey<IUsersService>).returns.toEqualTypeOf<
      kernel.IEventKey<IUsersService>
    >();
  });

  it("exports the module definition types", () => {
    expectTypeOf(kernel.defineModule<IUsersService>).returns.toEqualTypeOf<
      kernel.IModuleDefinition<IUsersService>
    >();
    expectTypeOf<kernel.IModuleDefinition<IUsersService>>().toExtend<kernel.IModuleManifest>();
    expectTypeOf<kernel.IModuleDefinition<IUsersService>["register"]>().toEqualTypeOf<
      kernel.TModuleHook<IUsersService>
    >();
  });

  it("exports the kernel types", () => {
    expectTypeOf(kernel.createKernel).parameters.toEqualTypeOf<[kernel.IKernelOptions]>();
    expectTypeOf(kernel.createKernel).returns.toEqualTypeOf<kernel.IKernel>();
    expectTypeOf<kernel.IKernel["getState"]>().returns.toEqualTypeOf<kernel.TKernelState>();
    expectTypeOf<kernel.IKernelOptions["modules"][number]["register"]>()
      .parameter(0)
      .toEqualTypeOf<kernel.IModuleContext>();
  });

  it("exports the logger interface", () => {
    expectTypeOf(kernel.createConsoleLogger).returns.toEqualTypeOf<kernel.ILogger>();
  });

  it("exports the log fields type", () => {
    expectTypeOf<kernel.ILogger["info"]>().parameter(1).toEqualTypeOf<kernel.TLogFields | undefined>();
  });
});
