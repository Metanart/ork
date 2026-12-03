import { describe, expectTypeOf, it } from "vitest";
import * as kernel from "./index.js";

describe("@ork/kernel entry point types", () => {
  it("exposes the entry point as an object type", () => {
    expectTypeOf(kernel).toBeObject();
  });
});
