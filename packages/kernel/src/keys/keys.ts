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

interface ITypedKey<GKind extends TKeyKind, in out GValue> extends IKey<GKind> {
  readonly [keyType]: GValue;
}

export interface IServiceKey<in out GService> extends ITypedKey<"service", GService> {}

export interface IExtensionPointKey<in out GContribution>
  extends ITypedKey<"extension-point", GContribution> {}

export interface IEventKey<in out GPayload> extends ITypedKey<"event", GPayload> {}

function createKey<GKind extends TKeyKind, GValue>(
  kind: GKind,
  keyId: string,
): ITypedKey<GKind, GValue> {
  const [ownerId = "", ...nameSegments] = keyId.split(".");
  const isValid =
    nameSegments.length > 0 && [ownerId, ...nameSegments].every(isValidModuleIdFormat);
  if (!isValid) {
    throw new KernelError("INVALID_ID", { message: `Invalid key id "${keyId}"` });
  }
  const key: IKey<GKind> = { kind, id: keyId, ownerId, isKernel: ownerId === KERNEL_ID };
  return Object.freeze(key) as ITypedKey<GKind, GValue>;
}

export function createServiceKey<GService>(keyId: string): IServiceKey<GService> {
  return createKey("service", keyId);
}

export function createExtensionPointKey<GContribution>(
  keyId: string,
): IExtensionPointKey<GContribution> {
  return createKey("extension-point", keyId);
}

export function createEventKey<GPayload>(keyId: string): IEventKey<GPayload> {
  return createKey("event", keyId);
}
