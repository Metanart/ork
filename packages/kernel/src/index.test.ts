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
});
