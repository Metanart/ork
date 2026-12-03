import { assert, expect } from "vitest";
import { KernelError, isKernelError } from "../../src/errors/errors.js";
import type { TKernelErrorCode } from "../../src/errors/errors.js";

export async function expectKernelErrorRejection(
  promise: Promise<unknown>,
  code: TKernelErrorCode,
): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(KernelError);
  await expect(promise).rejects.toHaveProperty("code", code);
}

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
