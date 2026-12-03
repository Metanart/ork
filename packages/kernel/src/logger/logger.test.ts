import { afterEach, describe, expect, it, vi } from "vitest";
import { createConsoleLogger } from "./logger.js";
import type { ILogger } from "./logger.js";

type TConsoleMethod = "debug" | "info" | "warn" | "error" | "log" | "trace";

interface IConsoleCall {
  readonly method: TConsoleMethod;
  readonly values: readonly unknown[];
}

interface IFakeConsole {
  readonly console: Readonly<Record<TConsoleMethod, (...values: unknown[]) => void>>;
  readonly calls: readonly IConsoleCall[];
}

function createFakeConsole(): IFakeConsole {
  const calls: IConsoleCall[] = [];
  const createRecordingMethod =
    (method: TConsoleMethod) =>
    (...values: unknown[]): void => {
      calls.push({ method, values });
    };
  return {
    console: {
      debug: createRecordingMethod("debug"),
      info: createRecordingMethod("info"),
      warn: createRecordingMethod("warn"),
      error: createRecordingMethod("error"),
      log: createRecordingMethod("log"),
      trace: createRecordingMethod("trace"),
    },
    calls,
  };
}

function installFakeConsole(): IFakeConsole {
  const fake = createFakeConsole();
  vi.stubGlobal("console", fake.console);
  return fake;
}

const levels: readonly (keyof ILogger)[] = ["debug", "info", "warn", "error"];

describe("createConsoleLogger", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns a logger with the debug, info, warn and error levels", () => {
    const logger = createConsoleLogger();

    expect(Object.keys(logger).sort()).toEqual(["debug", "error", "info", "warn"]);
    for (const level of levels) {
      expect(logger[level]).toBeTypeOf("function");
    }
  });

  it("returns a frozen logger", () => {
    const logger = createConsoleLogger();

    expect(Object.isFrozen(logger)).toBe(true);
  });

  describe.each(levels)("%s", (level) => {
    it("writes the message and the fields to the console method of the same level", () => {
      const fake = installFakeConsole();
      const logger = createConsoleLogger();
      const fields = { invoiceId: "inv-1", amount: 42 };

      logger[level]("invoice paid", fields);

      expect(fake.calls).toStrictEqual([{ method: level, values: ["invoice paid", fields] }]);
    });

    it("writes only the message when no fields are given", () => {
      const fake = installFakeConsole();
      const logger = createConsoleLogger();

      logger[level]("started");

      expect(fake.calls).toStrictEqual([{ method: level, values: ["started"] }]);
    });
  });
});
