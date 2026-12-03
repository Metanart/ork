import type { IActingModule } from "../../src/key-access/key-access.js";
import type { IKernelStateHolder, TKernelState } from "../../src/kernel-state/kernel-state.js";

export const pathsByState: Readonly<Record<TKernelState, readonly TKernelState[]>> = {
  created: [],
  registering: ["registering"],
  starting: ["registering", "starting"],
  running: ["registering", "starting", "running"],
  stopping: ["registering", "starting", "running", "stopping"],
  stopped: ["registering", "starting", "running", "stopping", "stopped"],
  failed: ["failed"],
};

export function createActingModule(moduleId: string, ...dependsOn: string[]): IActingModule {
  return { id: moduleId, dependsOn };
}

export function moveStateHolderTo(stateHolder: IKernelStateHolder, state: TKernelState): void {
  for (const nextState of pathsByState[state]) {
    stateHolder.transitionTo(nextState);
  }
}

export function moveStateHolderFromRegisteringTo(
  stateHolder: IKernelStateHolder,
  state: TKernelState,
): void {
  if (state === "created") {
    throw new Error("A kernel state holder cannot return to the created state");
  }
  const path = state === "failed" ? pathsByState.failed : pathsByState[state].slice(1);
  for (const nextState of path) {
    stateHolder.transitionTo(nextState);
  }
}
