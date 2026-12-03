import { describe, expect, it } from "vitest";
import { captureError } from "../../test/fixtures/capture-error.js";
import { isKernelError } from "../errors/errors.js";
import { createEventKey, createExtensionPointKey, createServiceKey } from "./keys.js";
import type { IKey, TKeyKind } from "./keys.js";

interface IKeyFactoryCase {
  readonly factoryName: string;
  readonly kind: TKeyKind;
  readonly create: (keyId: string) => IKey;
}

const keyFactories: readonly IKeyFactoryCase[] = [
  {
    factoryName: "createServiceKey",
    kind: "service",
    create: (keyId) => createServiceKey<unknown>(keyId),
  },
  {
    factoryName: "createExtensionPointKey",
    kind: "extension-point",
    create: (keyId) => createExtensionPointKey<unknown>(keyId),
  },
  { factoryName: "createEventKey", kind: "event", create: (keyId) => createEventKey<unknown>(keyId) },
];

describe.each(keyFactories)("$factoryName", ({ kind, create }) => {
  it("keeps the given id", () => {
    const key = create("users.repository");

    expect(key.id).toBe("users.repository");
  });

  it("derives the owner from the id prefix", () => {
    const key = create("users.repository");

    expect(key.ownerId).toBe("users");
  });

  it("derives a hyphenated owner from the id prefix", () => {
    const key = create("user-profile.settings");

    expect(key.ownerId).toBe("user-profile");
  });

  it("does not mark a key owned by a module as a kernel key", () => {
    const key = create("users.repository");

    expect(key.isKernel).toBe(false);
  });

  it("marks a key with the kernel prefix as a kernel key owned by the kernel", () => {
    const key = create("kernel.logger");

    expect(key.isKernel).toBe(true);
    expect(key.ownerId).toBe("kernel");
  });

  it("does not mark a key whose owner only starts with kernel as a kernel key", () => {
    const key = create("kernel-tools.logger");

    expect(key.isKernel).toBe(false);
    expect(key.ownerId).toBe("kernel-tools");
  });

  it(`creates a key of kind ${kind}`, () => {
    const key = create("users.repository");

    expect(key.kind).toBe(kind);
  });

  it("rejects an empty id with INVALID_ID", () => {
    const error = captureError(() => create(""));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it.each(["users", "kernel"])("rejects the id %s without a name with INVALID_ID", (keyId) => {
    const error = captureError(() => create(keyId));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it("rejects an id with an empty name with INVALID_ID", () => {
    const error = captureError(() => create("users."));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it("rejects an id with an empty owner with INVALID_ID", () => {
    const error = captureError(() => create(".repository"));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it.each([
    "Users.repository",
    "1users.repository",
    "users-.repository",
    "user--profile.settings",
    "user profile.settings",
  ])(
    "rejects the id %s with an invalid owner with INVALID_ID",
    (keyId) => {
      const error = captureError(() => create(keyId));

      expect(isKernelError(error, "INVALID_ID")).toBe(true);
    },
  );

  it("accepts a name of several dot-separated segments and takes the owner from the first one", () => {
    const key = create("billing.invoice.paid");

    expect(key.id).toBe("billing.invoice.paid");
    expect(key.ownerId).toBe("billing");
  });

  it("accepts the reserved kernel as a name segment", () => {
    const key = create("users.kernel");

    expect(key.ownerId).toBe("users");
    expect(key.isKernel).toBe(false);
  });

  it.each([
    "users.Repository",
    "users.my repository",
    "users.1repository",
    "users.repository-",
    "users.my--repository",
    "users.invoice..paid",
    "users.invoice.",
    "users.invoice.Paid",
  ])("rejects the id %s with an invalid name with INVALID_ID", (keyId) => {
    const error = captureError(() => create(keyId));

    expect(isKernelError(error, "INVALID_ID")).toBe(true);
  });

  it("rejects an invalid id without a module id on the error", () => {
    const error = captureError(() => create("users.Repository"));

    expect(error).toHaveProperty("code", "INVALID_ID");
    expect(error).toHaveProperty("moduleId", undefined);
  });

  it("returns a frozen key", () => {
    const key = create("users.repository");

    expect(Object.isFrozen(key)).toBe(true);
  });

  it("does not let the key id be changed", () => {
    const key = create("users.repository");

    const changed = Reflect.set(key, "id", "billing.repository");

    expect(changed).toBe(false);
    expect(key.id).toBe("users.repository");
  });

  it("does not let the key owner be changed", () => {
    const key = create("users.repository");

    const changed = Reflect.set(key, "ownerId", "billing");

    expect(changed).toBe(false);
    expect(key.ownerId).toBe("users");
  });

  it("does not let a module key be turned into a kernel key", () => {
    const key = create("users.repository");

    const changed = Reflect.set(key, "isKernel", true);

    expect(changed).toBe(false);
    expect(key.isKernel).toBe(false);
  });
});
