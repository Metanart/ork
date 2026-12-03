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
  id: string,
): ITypedKey<GKind, GValue> {
  const [ownerId = "", ...nameSegments] = id.split(".");
  const isValid =
    nameSegments.length > 0 && [ownerId, ...nameSegments].every(isValidModuleIdFormat);
  if (!isValid) {
    throw new KernelError("INVALID_ID", { message: `Invalid key id "${id}"` });
  }
  const key: IKey<GKind> = { kind, id, ownerId, isKernel: ownerId === KERNEL_ID };
  return Object.freeze(key) as ITypedKey<GKind, GValue>;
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
