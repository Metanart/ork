import { describe, expect, inject, it } from "vitest";
import type { TTestEnvironment } from "../../test/fixtures/test-environment.js";

const hasDocumentIn: Readonly<Record<TTestEnvironment, boolean>> = {
  node: false,
  browser: true,
};

describe("test environment of isomorphic kernel tests", () => {
  it("is declared by the test project", () => {
    const environment = inject("testEnvironment");

    expect(["node", "browser"]).toContain(environment);
  });

  it("has the browser-only document global only in the browser", () => {
    const environment = inject("testEnvironment");

    const hasDocument = "document" in globalThis;

    expect(hasDocument).toBe(hasDocumentIn[environment]);
  });
});
