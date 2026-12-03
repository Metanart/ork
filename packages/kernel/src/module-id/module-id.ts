import { KernelError } from "../errors/errors.js";

export const KERNEL_ID = "kernel";

const moduleIdPattern = /^[a-z](?:[a-z0-9]|-(?=[a-z0-9]))*$/;

export function isValidModuleIdFormat(id: string): boolean {
  return moduleIdPattern.test(id);
}

export function assertModuleId(id: string): void {
  if (!isValidModuleIdFormat(id)) {
    throw new KernelError("INVALID_ID", { message: `Invalid module id "${id}"` });
  }
  if (id === KERNEL_ID) {
    throw new KernelError("INVALID_ID", { message: `The module id "${KERNEL_ID}" is reserved` });
  }
}
