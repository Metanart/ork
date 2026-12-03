import { assertType, describe, expectTypeOf, it } from "vitest";
import { createConsoleLogger } from "./logger.js";
import type { ILogger, TLogFields } from "./logger.js";

function noop(): void {}

describe("ILogger", () => {
  it("has exactly the debug, info, warn and error levels", () => {
    expectTypeOf<keyof ILogger>().toEqualTypeOf<"debug" | "info" | "warn" | "error">();
  });

  it("takes a message and optional fields at every level", () => {
    expectTypeOf<ILogger["debug"]>().toEqualTypeOf<(message: string, fields?: TLogFields) => void>();
    expectTypeOf<ILogger["info"]>().toEqualTypeOf<(message: string, fields?: TLogFields) => void>();
    expectTypeOf<ILogger["warn"]>().toEqualTypeOf<(message: string, fields?: TLogFields) => void>();
    expectTypeOf<ILogger["error"]>().toEqualTypeOf<(message: string, fields?: TLogFields) => void>();
  });

  it("is satisfied by an object with all four levels", () => {
    assertType<ILogger>({ debug: noop, info: noop, warn: noop, error: noop });
  });

  it("is not satisfied by an object without the debug level", () => {
    // @ts-expect-error
    assertType<ILogger>({ info: noop, warn: noop, error: noop });
  });

  it("is not satisfied by an object without the info level", () => {
    // @ts-expect-error
    assertType<ILogger>({ debug: noop, warn: noop, error: noop });
  });

  it("is not satisfied by an object without the warn level", () => {
    // @ts-expect-error
    assertType<ILogger>({ debug: noop, info: noop, error: noop });
  });

  it("is not satisfied by an object without the error level", () => {
    // @ts-expect-error
    assertType<ILogger>({ debug: noop, info: noop, warn: noop });
  });

  it("does not accept a message that is not a string", () => {
    const logger = createConsoleLogger();

    // @ts-expect-error
    logger.info(42);
  });
});

describe("TLogFields", () => {
  it("is a read-only record of values", () => {
    expectTypeOf<TLogFields>().toEqualTypeOf<Readonly<Record<string, unknown>>>();
  });

  it("does not allow assigning a field", () => {
    const fields: TLogFields = { invoiceId: "inv-1" };

    // @ts-expect-error
    fields.invoiceId = "inv-2";
  });
});

describe("createConsoleLogger", () => {
  it("returns a logger", () => {
    expectTypeOf(createConsoleLogger).returns.toEqualTypeOf<ILogger>();
  });
});
