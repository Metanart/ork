import { describe, expect, it } from "vitest";
import { captureError } from "../../test/fixtures/capture-error.js";
import { isKernelError } from "../errors/errors.js";
import { assertModuleId } from "./module-id.js";

const validIds = [
  "users",
  "a",
  "billing2",
  "a1b2",
  "user-profile",
  "a-b-c",
  "x9-y8",
  "kernels",
  "kernel-tools",
];

describe("assertModuleId", () => {
  it.each(validIds)("accepts the valid module id %s", (moduleId) => {
    expect(() => assertModuleId(moduleId)).not.toThrow();
  });

  it("rejects an empty string with INVALID_ID", () => {
    const error = captureError(() => assertModuleId(""));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it.each(["Users", "uSers", "USERS"])(
    "rejects the id %s with uppercase letters with INVALID_ID",
    (moduleId) => {
      const error = captureError(() => assertModuleId(moduleId));

      expect(isKernelError(error, "INVALID_ID")).toBe(true);
    },
  );

  it.each(["user profile", " users", "users "])(
    "rejects the id '%s' with spaces with INVALID_ID",
    (moduleId) => {
      const error = captureError(() => assertModuleId(moduleId));

      expect(isKernelError(error, "INVALID_ID")).toBe(true);
    },
  );

  it.each(["users.billing", "users."])("rejects the id %s with dots with INVALID_ID", (moduleId) => {
    const error = captureError(() => assertModuleId(moduleId));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it.each(["1users", "9"])("rejects the id %s with a leading digit with INVALID_ID", (moduleId) => {
    const error = captureError(() => assertModuleId(moduleId));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it("rejects an id with a leading hyphen with INVALID_ID", () => {
    const error = captureError(() => assertModuleId("-users"));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it.each(["users-", "user-profile-"])(
    "rejects the id %s with a trailing hyphen with INVALID_ID",
    (moduleId) => {
      const error = captureError(() => assertModuleId(moduleId));

      expect(isKernelError(error, "INVALID_ID")).toBe(true);
    },
  );

  it.each(["user--profile", "a---b"])(
    "rejects the id %s with a double hyphen with INVALID_ID",
    (moduleId) => {
      const error = captureError(() => assertModuleId(moduleId));

      expect(isKernelError(error, "INVALID_ID")).toBe(true);
    },
  );

  it.each(["user_profile", "café", "users!"])(
    "rejects the id %s with characters other than Latin letters, digits and hyphens with INVALID_ID",
    (moduleId) => {
      const error = captureError(() => assertModuleId(moduleId));

      expect(isKernelError(error, "INVALID_ID")).toBe(true);
    },
  );

  it("rejects the reserved id kernel with INVALID_ID", () => {
    const error = captureError(() => assertModuleId("kernel"));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it.each(["Users", "kernel"])("rejects the id %s without a module id on the error", (moduleId) => {
    const error = captureError(() => assertModuleId(moduleId));

    expect(error).toHaveProperty("code", "INVALID_ID");
    expect(error).toHaveProperty("moduleId", undefined);
  });
});
