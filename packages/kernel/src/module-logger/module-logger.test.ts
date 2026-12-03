import { describe, expect, it } from "vitest";
import { createRecordingLogger } from "../../test/fixtures/recording-logger.js";
import type { TLogLevel } from "../logger/logger.js";
import { createModuleLogger } from "./module-logger.js";

const levels: readonly TLogLevel[] = ["debug", "info", "warn", "error"];

describe("createModuleLogger", () => {
  it("returns a frozen logger", () => {
    const parent = createRecordingLogger();

    const logger = createModuleLogger(parent.logger, "billing");

    expect(Object.isFrozen(logger)).toBe(true);
  });

  describe.each(levels)("%s", (level) => {
    it("writes the record to the same level of the parent logger", () => {
      const parent = createRecordingLogger();
      const logger = createModuleLogger(parent.logger, "billing");

      logger[level]("invoice paid");

      expect(parent.records.map((record) => record.level)).toEqual([level]);
    });

    it("keeps the message", () => {
      const parent = createRecordingLogger();
      const logger = createModuleLogger(parent.logger, "billing");

      logger[level]("invoice paid");

      expect(parent.records[0]?.message).toBe("invoice paid");
    });

    it("adds the module id to the fields of a record without fields", () => {
      const parent = createRecordingLogger();
      const logger = createModuleLogger(parent.logger, "billing");

      logger[level]("invoice paid");

      expect(parent.records[0]?.fields).toStrictEqual({ moduleId: "billing" });
    });

    it("keeps the fields passed by the caller and adds the module id", () => {
      const parent = createRecordingLogger();
      const logger = createModuleLogger(parent.logger, "billing");

      logger[level]("invoice paid", { invoiceId: "inv-1", amount: 42 });

      expect(parent.records[0]?.fields).toStrictEqual({
        invoiceId: "inv-1",
        amount: 42,
        moduleId: "billing",
      });
    });

    it("does not let a moduleId field passed by the caller replace the module id", () => {
      const parent = createRecordingLogger();
      const logger = createModuleLogger(parent.logger, "billing");

      logger[level]("invoice paid", { moduleId: "users", invoiceId: "inv-1" });

      expect(parent.records[0]?.fields).toStrictEqual({
        moduleId: "billing",
        invoiceId: "inv-1",
      });
    });

    it("does not change the fields object passed by the caller", () => {
      const parent = createRecordingLogger();
      const logger = createModuleLogger(parent.logger, "billing");
      const fields = { moduleId: "users", invoiceId: "inv-1" };

      logger[level]("invoice paid", fields);

      expect(fields).toStrictEqual({ moduleId: "users", invoiceId: "inv-1" });
    });
  });

  it("writes one record to the parent logger for every call", () => {
    const parent = createRecordingLogger();
    const logger = createModuleLogger(parent.logger, "billing");

    logger.info("first");
    logger.error("second");

    expect(parent.records.map((record) => record.message)).toEqual(["first", "second"]);
  });

  it("adds its own module id when several module loggers share a parent", () => {
    const parent = createRecordingLogger();
    const billing = createModuleLogger(parent.logger, "billing");
    const users = createModuleLogger(parent.logger, "users");

    billing.info("from billing");
    users.info("from users");

    expect(parent.records.map((record) => record.fields)).toStrictEqual([
      { moduleId: "billing" },
      { moduleId: "users" },
    ]);
  });
});
