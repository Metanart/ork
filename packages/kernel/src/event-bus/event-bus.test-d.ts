import { describe, expectTypeOf, it } from "vitest";
import { createEventKey } from "../keys/keys.js";
import type { IEventBus, IModuleEventBus } from "./event-bus.js";

interface IInvoicePaid {
  readonly invoiceId: string;
}

interface IUserCreated {
  readonly userId: number;
}

interface IKernelStarted {
  readonly moduleCount: number;
}

declare const eventBus: IEventBus;
declare const moduleEventBus: IModuleEventBus;
declare const widePayload: IInvoicePaid | IUserCreated;

const invoicePaidKey = createEventKey<IInvoicePaid>("billing.invoice-paid");
const kernelStartedKey = createEventKey<IKernelStarted>("kernel.started");

describe("event bus types", () => {
  it("infers the handler payload type from the event key", () => {
    moduleEventBus.subscribe(invoicePaidKey, (payload) => {
      expectTypeOf(payload).toEqualTypeOf<IInvoicePaid>();
    });
  });

  it("accepts an asynchronous handler", () => {
    expectTypeOf(moduleEventBus.subscribe<IInvoicePaid>).toBeCallableWith(
      invoicePaidKey,
      async (payload: IInvoicePaid) => {
        await Promise.resolve(payload);
      },
    );
  });

  it("returns an unsubscribe function from subscribing", () => {
    expectTypeOf(moduleEventBus.subscribe(invoicePaidKey, () => {})).toEqualTypeOf<() => void>();
  });

  it("does not accept a handler of another payload type", () => {
    // @ts-expect-error
    moduleEventBus.subscribe(invoicePaidKey, (payload: IUserCreated) => payload);
  });

  it("returns a promise of nothing from publishing", () => {
    expectTypeOf(
      moduleEventBus.publish(invoicePaidKey, { invoiceId: "inv-1" }),
    ).toEqualTypeOf<Promise<void>>();
  });

  it("does not accept a payload of another type when publishing", () => {
    const userCreated: IUserCreated = { userId: 1 };

    // @ts-expect-error
    void moduleEventBus.publish(invoicePaidKey, userCreated);
  });

  it("does not accept a payload without the fields of the key payload type", () => {
    // @ts-expect-error
    void moduleEventBus.publish(invoicePaidKey, {});
  });

  it("takes the payload type from the key and not from the published payload", () => {
    const wideKey = createEventKey<IInvoicePaid | IUserCreated>("billing.invoice-paid");

    expectTypeOf(moduleEventBus.publish<IInvoicePaid | IUserCreated>).toBeCallableWith(
      wideKey,
      widePayload,
    );
    // @ts-expect-error
    void moduleEventBus.publish(invoicePaidKey, widePayload);
  });

  it("infers the handler payload type of a kernel event from the key", () => {
    eventBus.createModuleEventBus({ id: "shell", dependsOn: [] }).subscribe(
      kernelStartedKey,
      (payload) => {
        expectTypeOf(payload).toEqualTypeOf<IKernelStarted>();
      },
    );
  });

  it("does not accept a kernel event payload of another type", () => {
    // @ts-expect-error
    void eventBus.publishKernelEvent(kernelStartedKey, { invoiceId: "inv-1" });
  });
});
