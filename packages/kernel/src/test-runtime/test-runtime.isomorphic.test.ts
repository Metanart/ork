import { describe, expect, inject, it } from "vitest";
import type { TTestRuntime } from "../../test/fixtures/test-runtime.js";

const hasDocumentIn: Readonly<Record<TTestRuntime, boolean>> = {
  node: false,
  browser: true,
};

describe("test runtime of isomorphic kernel tests", () => {
  it("is declared by the test project", () => {
    const runtime = inject("testRuntime");

    expect(["node", "browser"]).toContain(runtime);
  });

  it("has the browser-only document global only in the browser", () => {
    const runtime = inject("testRuntime");

    const hasDocument = "document" in globalThis;

    expect(hasDocument).toBe(hasDocumentIn[runtime]);
  });
});
