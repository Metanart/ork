import { KernelError } from "../errors/errors.js";

export type TKernelState =
  | "created"
  | "registering"
  | "starting"
  | "running"
  | "stopping"
  | "stopped"
  | "failed";

export type TKernelAction =
  | "provide-service"
  | "get-service"
  | "declare-extension-point"
  | "contribute-to-extension-point"
  | "read-contributions"
  | "subscribe-to-event"
  | "publish-event";

export interface IKernelStateHolder {
  readonly getState: () => TKernelState;
  readonly transitionTo: (state: TKernelState) => void;
  readonly assertActionAllowed: (action: TKernelAction) => void;
}

const allowedTransitions: Readonly<Record<TKernelState, readonly TKernelState[]>> = {
  created: ["registering", "failed"],
  registering: ["starting", "failed"],
  starting: ["running", "failed"],
  running: ["stopping"],
  stopping: ["stopped"],
  stopped: [],
  failed: [],
};

const actionPhases: Readonly<Record<TKernelAction, readonly TKernelState[]>> = {
  "provide-service": ["registering"],
  "get-service": ["registering", "starting", "running", "stopping"],
  "declare-extension-point": ["registering"],
  "contribute-to-extension-point": ["registering"],
  "read-contributions": ["starting", "running", "stopping"],
  "subscribe-to-event": ["registering", "starting"],
  "publish-event": ["starting", "running", "stopping"],
};

export function createKernelStateHolder(): IKernelStateHolder {
  let state: TKernelState = "created";

  return Object.freeze({
    getState: () => state,
    transitionTo: (next: TKernelState): void => {
      if (!allowedTransitions[state].includes(next)) {
        throw new KernelError("INVALID_STATE", {
          message: `Cannot move the kernel from "${state}" to "${next}"`,
        });
      }
      state = next;
    },
    assertActionAllowed: (action: TKernelAction): void => {
      if (!actionPhases[action].includes(state)) {
        throw new KernelError("INVALID_STATE", {
          message: `Action "${action}" is not allowed in the "${state}" state`,
        });
      }
    },
  });
}
