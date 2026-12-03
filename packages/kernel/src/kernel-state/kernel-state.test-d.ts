import { describe, expectTypeOf, it } from "vitest";
import { createKernelStateHolder } from "./kernel-state.js";
import type { TKernelAction, TKernelState } from "./kernel-state.js";

describe("kernel state types", () => {
  it("defines the states as a closed set", () => {
    expectTypeOf<TKernelState>().toEqualTypeOf<
      "created" | "registering" | "starting" | "running" | "stopping" | "stopped" | "failed"
    >();
  });

  it("defines the actions as a closed set", () => {
    expectTypeOf<TKernelAction>().toEqualTypeOf<
      | "provide-service"
      | "provide-kernel-service"
      | "get-service"
      | "declare-extension-point"
      | "declare-kernel-extension-point"
      | "contribute-to-extension-point"
      | "read-contributions"
      | "subscribe-to-event"
      | "publish-event"
    >();
  });

  it("types the current state as a kernel state", () => {
    const holder = createKernelStateHolder();

    expectTypeOf(holder.getState()).toEqualTypeOf<TKernelState>();
  });

  it("does not accept an unknown state as a transition target", () => {
    const holder = createKernelStateHolder();

    // @ts-expect-error
    holder.transitionTo("paused");
  });

  it("does not accept an unknown action", () => {
    const holder = createKernelStateHolder();

    // @ts-expect-error
    holder.assertActionAllowed("delete-service");
  });

  it("does not accept an unknown state where a kernel state is expected", () => {
    // @ts-expect-error
    const state: TKernelState = "paused";
  });

  it("does not accept an unknown action where a kernel action is expected", () => {
    // @ts-expect-error
    const action: TKernelAction = "delete-service";
  });
});
