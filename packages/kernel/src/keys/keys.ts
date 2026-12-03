import { KernelError } from "../errors/errors.js";
import { isValidModuleIdFormat, KERNEL_ID } from "../module-id/module-id.js";

declare const keyType: unique symbol;

export type TKeyKind = "service" | "extension-point" | "event";

export interface IKey<GKind extends TKeyKind = TKeyKind> {
  readonly kind: GKind;
  readonly id: string;
  readonly ownerId: string;
  readonly isKernel: boolean;
}

export interface IServiceKey<GService> extends IKey<"service"> {
  readonly [keyType]?: GService;
}

export interface IExtensionPointKey<GContribution> extends IKey<"extension-point"> {
  readonly [keyType]?: GContribution;
}

export interface IEventKey<GPayload> extends IKey<"event"> {
  readonly [keyType]?: GPayload;
}

function createKey<GKind extends TKeyKind>(kind: GKind, id: string): IKey<GKind> {
  const separatorIndex = id.indexOf(".");
  const ownerId = id.slice(0, separatorIndex);
  const name = id.slice(separatorIndex + 1);
  if (separatorIndex === -1 || name === "" || !isValidModuleIdFormat(ownerId)) {
    throw new KernelError("INVALID_ID", { message: `Invalid key id "${id}"` });
  }
  return Object.freeze({ kind, id, ownerId, isKernel: ownerId === KERNEL_ID });
}

export function createServiceKey<GService>(id: string): IServiceKey<GService> {
  return createKey("service", id);
}

export function createExtensionPointKey<GContribution>(
  id: string,
): IExtensionPointKey<GContribution> {
  return createKey("extension-point", id);
}

export function createEventKey<GPayload>(id: string): IEventKey<GPayload> {
  return createKey("event", id);
}
