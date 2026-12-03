import { describe, expect, it } from "vitest";
import * as kernel from "./index.js";

describe("@ork/kernel entry point", () => {
  it("loads as an ES module", () => {
    expect(kernel).toBeTypeOf("object");
  });

  it("exports the service key factory", () => {
    const key = kernel.createServiceKey<unknown>("users.repository");

    expect(key.kind).toBe("service");
  });

  it("exports the extension point key factory", () => {
    const key = kernel.createExtensionPointKey<unknown>("shell.menu");

    expect(key.kind).toBe("extension-point");
  });

  it("exports the event key factory", () => {
    const key = kernel.createEventKey<unknown>("billing.invoice-paid");

    expect(key.kind).toBe("event");
  });

  it("exports the module definition function", () => {
    const definition = kernel.defineModule({
      id: "users",
      version: "1.0.0",
      dependsOn: [],
      register: () => {},
    });

    expect(definition.id).toBe("users");
  });

  it("exports the kernel factory", () => {
    const createdKernel = kernel.createKernel({ modules: [] });

    expect(createdKernel.getState()).toBe("created");
  });

  it("exports the console logger factory", () => {
    const logger = kernel.createConsoleLogger();

    expect(logger.info).toBeTypeOf("function");
  });
});
