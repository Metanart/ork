import { assert, expect } from "vitest";
import { isKernelError } from "../../src/errors/errors.js";
import type { KernelError, TKernelErrorCode } from "../../src/errors/errors.js";

export function expectKernelError<GCode extends TKernelErrorCode>(
  error: unknown,
  code: GCode,
): asserts error is KernelError<GCode> {
  expect(
    isKernelError(error, code),
    `expected a kernel error with code ${code}, got ${String(error)}`,
  ).toBe(true);
  assert(isKernelError(error, code));
}
