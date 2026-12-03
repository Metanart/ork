import { KernelError } from "../errors/errors.js";

export const KERNEL_ID = "kernel";

const moduleIdPattern = /^[a-z](?:[a-z0-9]|-(?=[a-z0-9]))*$/;

export function isValidModuleIdFormat(moduleId: string): boolean {
  return moduleIdPattern.test(moduleId);
}

export function assertModuleId(moduleId: string): void {
  if (!isValidModuleIdFormat(moduleId)) {
    throw new KernelError("INVALID_ID", { message: `Invalid module id "${moduleId}"` });
  }
  if (moduleId === KERNEL_ID) {
    throw new KernelError("INVALID_ID", { message: `The module id "${KERNEL_ID}" is reserved` });
  }
}
