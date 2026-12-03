import { describe, expectTypeOf, it } from "vitest";
import { createKernelStateHolder } from "../kernel-state/kernel-state.js";
import { createEventKey, createExtensionPointKey, createServiceKey } from "../keys/keys.js";
import { createServiceRegistry } from "./service-registry.js";
import type { IModuleServices, IServiceRegistry } from "./service-registry.js";

interface IUsersService {
  readonly findName: (userId: string) => string;
}

interface IAdminService extends IUsersService {
  readonly ban: (userId: string) => void;
}

interface IBillingService {
  readonly charge: (amount: number) => boolean;
}

declare const registry: IServiceRegistry;
declare const usersServices: IModuleServices;
declare const usersService: IUsersService;
declare const adminService: IAdminService;
declare const billingService: IBillingService;

const usersKey = createServiceKey<IUsersService>("users.repository");
const kernelKey = createServiceKey<IUsersService>("kernel.users");

describe("createServiceRegistry types", () => {
  it("takes a kernel state holder and returns a service registry", () => {
    expectTypeOf(createServiceRegistry).toBeCallableWith({
      stateHolder: createKernelStateHolder(),
    });
    expectTypeOf(createServiceRegistry).returns.toEqualTypeOf<IServiceRegistry>();
  });

  it("does not create a registry without a kernel state holder", () => {
    // @ts-expect-error
    createServiceRegistry({});
  });
});

describe("IModuleServices types", () => {
  it("infers the type of the obtained service from the key", () => {
    expectTypeOf(usersServices.get(usersKey)).toEqualTypeOf<IUsersService>();
  });

  it("infers the type of an obtained kernel service from the key", () => {
    expectTypeOf(usersServices.get(kernelKey)).toEqualTypeOf<IUsersService>();
  });

  it("accepts a service of the key type", () => {
    expectTypeOf(usersServices.provide(usersKey, usersService)).toEqualTypeOf<void>();
  });

  it("accepts a service whose type extends the key type", () => {
    expectTypeOf(usersServices.provide(usersKey, adminService)).toEqualTypeOf<void>();
  });

  it("does not compile providing a service of the wrong type", () => {
    // @ts-expect-error
    usersServices.provide(usersKey, billingService);
  });

  it("does not compile providing a service that lacks a member of the key type", () => {
    // @ts-expect-error
    usersServices.provide(usersKey, {});
  });

  it("does not infer the service type from the provided object", () => {
    const adminKey = createServiceKey<IAdminService>("users.admin");

    // @ts-expect-error
    usersServices.provide(adminKey, usersService);
  });

  it("does not accept an extension point key", () => {
    const key = createExtensionPointKey<IUsersService>("users.menu");

    // @ts-expect-error
    usersServices.provide(key, usersService);
    // @ts-expect-error
    usersServices.get(key);
  });

  it("does not accept an event key", () => {
    const key = createEventKey<IUsersService>("users.created");

    // @ts-expect-error
    usersServices.provide(key, usersService);
    // @ts-expect-error
    usersServices.get(key);
  });

  it("does not accept a plain object with the fields of a key", () => {
    const key = { kind: "service", id: "users.repository", ownerId: "users", isKernel: false };

    // @ts-expect-error
    usersServices.get(key);
    // @ts-expect-error
    usersServices.provide(key, usersService);
  });

  it("exposes only providing and getting, with no way to name another module", () => {
    expectTypeOf<keyof IModuleServices>().toEqualTypeOf<"provide" | "get">();
  });

  it("does not accept a module id when getting a service", () => {
    // @ts-expect-error
    usersServices.get(usersKey, "billing");
  });

  it("does not accept a module id when providing a service", () => {
    // @ts-expect-error
    usersServices.provide(usersKey, usersService, "billing");
  });
});

describe("IServiceRegistry types", () => {
  it("accepts a kernel service of the key type", () => {
    expectTypeOf(registry.provideKernelService(kernelKey, usersService)).toEqualTypeOf<void>();
  });

  it("does not compile providing a kernel service of the wrong type", () => {
    // @ts-expect-error
    registry.provideKernelService(kernelKey, billingService);
  });

  it("does not infer the kernel service type from the provided object", () => {
    const adminKey = createServiceKey<IAdminService>("kernel.admin");

    // @ts-expect-error
    registry.provideKernelService(adminKey, usersService);
  });
});
