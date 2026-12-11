import { KernelError } from '../errors/errors.js'

export type TKernelState =
  'created' | 'registering' | 'starting' | 'running' | 'stopping' | 'stopped' | 'failed'

export type TKernelAction =
  | 'provide-service'
  | 'provide-kernel-service'
  | 'get-service'
  | 'declare-extension-point'
  | 'declare-kernel-extension-point'
  | 'contribute-to-extension-point'
  | 'read-contributions'
  | 'subscribe-to-event'
  | 'publish-event'

export interface IKernelStateHolder {
  readonly getState: () => TKernelState
  readonly transitionTo: (nextState: TKernelState) => void
  readonly assertActionAllowed: (action: TKernelAction) => void
}

const allowedNextStatesByState: Readonly<Record<TKernelState, readonly TKernelState[]>> = {
  created: ['registering', 'failed'],
  registering: ['starting', 'stopping', 'failed'],
  starting: ['running', 'stopping', 'failed'],
  running: ['stopping'],
  stopping: ['stopped', 'failed'],
  stopped: [],
  failed: []
}

const allowedStatesByAction: Readonly<Record<TKernelAction, readonly TKernelState[]>> = {
  'provide-service': ['registering'],
  'provide-kernel-service': ['created', 'registering'],
  'get-service': ['registering', 'starting', 'running', 'stopping'],
  'declare-extension-point': ['registering'],
  'declare-kernel-extension-point': ['created', 'registering'],
  'contribute-to-extension-point': ['registering'],
  'read-contributions': ['starting', 'running', 'stopping'],
  'subscribe-to-event': ['registering', 'starting'],
  'publish-event': ['starting', 'running', 'stopping']
}

export function createKernelStateHolder(): IKernelStateHolder {
  let state: TKernelState = 'created'

  return Object.freeze({
    getState: () => state,
    transitionTo: (nextState: TKernelState): void => {
      if (!allowedNextStatesByState[state].includes(nextState)) {
        throw new KernelError('INVALID_STATE', {
          message: `Cannot move the kernel from "${state}" to "${nextState}"`
        })
      }
      state = nextState
    },
    assertActionAllowed: (action: TKernelAction): void => {
      if (!allowedStatesByAction[action].includes(state)) {
        throw new KernelError('INVALID_STATE', {
          message: `Action "${action}" is not allowed in the "${state}" state`
        })
      }
    }
  })
}
