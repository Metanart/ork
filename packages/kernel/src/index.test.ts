import { describe, expect, it } from "vitest";
import * as kernel from "./index.js";

describe("@ork/kernel entry point", () => {
  it("loads as an ES module", () => {
    expect(kernel).toBeTypeOf("object");
  });
});
