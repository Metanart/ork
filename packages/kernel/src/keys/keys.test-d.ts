import { describe, expectTypeOf, it } from "vitest";
import { createEventKey, createExtensionPointKey, createServiceKey } from "./keys.js";
import type { IEventKey, IExtensionPointKey, IServiceKey } from "./keys.js";

interface IUsersService {
  readonly findName: (userId: string) => string;
}

interface IBillingService {
  readonly charge: (amount: number) => boolean;
}

interface IMenuItem {
  readonly title: string;
}

interface IToolbarButton {
  readonly icon: number;
}

interface IInvoicePaid {
  readonly invoiceId: string;
}

interface IInvoiceCancelled {
  readonly reason: number;
}

declare function useService<GService>(key: IServiceKey<GService>): GService;
declare function contribute<GContribution>(
  key: IExtensionPointKey<GContribution>,
): GContribution;
declare function subscribe<GPayload>(key: IEventKey<GPayload>): GPayload;

describe("createServiceKey types", () => {
  it("returns a service key that carries the service type", () => {
    const key = createServiceKey<IUsersService>("users.service");

    expectTypeOf(key).toEqualTypeOf<IServiceKey<IUsersService>>();
  });

  it("lets the service type be inferred from the key", () => {
    const key = createServiceKey<IUsersService>("users.service");

    expectTypeOf(useService(key)).toEqualTypeOf<IUsersService>();
  });

  it("is not assignable to a service key of another service type", () => {
    const key = createServiceKey<IUsersService>("users.service");

    // @ts-expect-error
    const other: IServiceKey<IBillingService> = key;
  });

  it("types the key kind as service", () => {
    const key = createServiceKey<IUsersService>("users.service");

    expectTypeOf(key.kind).toEqualTypeOf<"service">();
  });
});

describe("createExtensionPointKey types", () => {
  it("returns an extension point key that carries the contribution type", () => {
    const key = createExtensionPointKey<IMenuItem>("shell.menu");

    expectTypeOf(key).toEqualTypeOf<IExtensionPointKey<IMenuItem>>();
  });

  it("lets the contribution type be inferred from the key", () => {
    const key = createExtensionPointKey<IMenuItem>("shell.menu");

    expectTypeOf(contribute(key)).toEqualTypeOf<IMenuItem>();
  });

  it("is not assignable to an extension point key of another contribution type", () => {
    const key = createExtensionPointKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    const other: IExtensionPointKey<IToolbarButton> = key;
  });

  it("types the key kind as extension-point", () => {
    const key = createExtensionPointKey<IMenuItem>("shell.menu");

    expectTypeOf(key.kind).toEqualTypeOf<"extension-point">();
  });
});

describe("createEventKey types", () => {
  it("returns an event key that carries the payload type", () => {
    const key = createEventKey<IInvoicePaid>("billing.invoice-paid");

    expectTypeOf(key).toEqualTypeOf<IEventKey<IInvoicePaid>>();
  });

  it("lets the payload type be inferred from the key", () => {
    const key = createEventKey<IInvoicePaid>("billing.invoice-paid");

    expectTypeOf(subscribe(key)).toEqualTypeOf<IInvoicePaid>();
  });

  it("is not assignable to an event key of another payload type", () => {
    const key = createEventKey<IInvoicePaid>("billing.invoice-paid");

    // @ts-expect-error
    const other: IEventKey<IInvoiceCancelled> = key;
  });

  it("types the key kind as event", () => {
    const key = createEventKey<IInvoicePaid>("billing.invoice-paid");

    expectTypeOf(key.kind).toEqualTypeOf<"event">();
  });
});

describe("key kinds", () => {
  it("does not accept an extension point key where a service key is expected", () => {
    const key = createExtensionPointKey<IUsersService>("users.service");

    // @ts-expect-error
    useService(key);
  });

  it("does not accept an event key where a service key is expected", () => {
    const key = createEventKey<IUsersService>("users.service");

    // @ts-expect-error
    useService(key);
  });

  it("does not accept a service key where an extension point key is expected", () => {
    const key = createServiceKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    contribute(key);
  });

  it("does not accept an event key where an extension point key is expected", () => {
    const key = createEventKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    contribute(key);
  });

  it("does not accept a service key where an event key is expected", () => {
    const key = createServiceKey<IInvoicePaid>("billing.invoice-paid");

    // @ts-expect-error
    subscribe(key);
  });

  it("does not accept an extension point key where an event key is expected", () => {
    const key = createExtensionPointKey<IInvoicePaid>("billing.invoice-paid");

    // @ts-expect-error
    subscribe(key);
  });
});

describe("key fields", () => {
  it("types the id, owner and kernel mark", () => {
    const key = createServiceKey<IUsersService>("users.service");

    expectTypeOf(key.id).toEqualTypeOf<string>();
    expectTypeOf(key.ownerId).toEqualTypeOf<string>();
    expectTypeOf(key.isKernel).toEqualTypeOf<boolean>();
  });

  it("does not allow the id to be reassigned", () => {
    const key = createServiceKey<IUsersService>("users.service");

    // @ts-expect-error
    key.id = "billing.service";
  });

  it("does not allow the owner to be reassigned", () => {
    const key = createExtensionPointKey<IMenuItem>("shell.menu");

    // @ts-expect-error
    key.ownerId = "billing";
  });

  it("does not allow the kernel mark to be reassigned", () => {
    const key = createEventKey<IInvoicePaid>("billing.invoice-paid");

    // @ts-expect-error
    key.isKernel = true;
  });
});
