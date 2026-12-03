import { describe, expectTypeOf, it } from "vitest";
import type { ILogger } from "../logger/logger.js";
import { createModuleLogger } from "./module-logger.js";

describe("createModuleLogger", () => {
  it("takes a parent logger and a module id and returns a logger", () => {
    expectTypeOf(createModuleLogger).toEqualTypeOf<(logger: ILogger, moduleId: string) => ILogger>();
  });
});
