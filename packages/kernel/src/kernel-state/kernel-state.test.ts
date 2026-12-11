import { describe, expect, it } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { isKernelError } from '../errors/errors.js'

import type { IKernelStateHolder, TKernelAction, TKernelState } from './kernel-state.js'
import { createKernelStateHolder } from './kernel-state.js'

const states: readonly TKernelState[] = [
  'created',
  'registering',
  'starting',
  'running',
  'stopping',
  'stopped',
  'failed'
]

const pathsToStates: Readonly<Record<TKernelState, readonly TKernelState[]>> = {
  created: [],
  registering: ['registering'],
  starting: ['registering', 'starting'],
  running: ['registering', 'starting', 'running'],
  stopping: ['registering', 'starting', 'running', 'stopping'],
  stopped: ['registering', 'starting', 'running', 'stopping', 'stopped'],
  failed: ['failed']
}

interface ITransition {
  readonly from: TKernelState
  readonly to: TKernelState
}

const allowedTransitions: readonly ITransition[] = [
  { from: 'created', to: 'registering' },
  { from: 'registering', to: 'starting' },
  { from: 'starting', to: 'running' },
  { from: 'running', to: 'stopping' },
  { from: 'stopping', to: 'stopped' },
  { from: 'created', to: 'failed' },
  { from: 'registering', to: 'failed' },
  { from: 'starting', to: 'failed' },
  { from: 'registering', to: 'stopping' },
  { from: 'starting', to: 'stopping' },
  { from: 'stopping', to: 'failed' }
]

const rejectedTransitions: readonly ITransition[] = states.flatMap((from) =>
  states
    .filter(
      (to) => !allowedTransitions.some((allowed) => allowed.from === from && allowed.to === to)
    )
    .map((to) => ({ from, to }))
)

interface IActionStates {
  readonly action: TKernelAction
  readonly allowedIn: readonly TKernelState[]
}

const actionStates: readonly IActionStates[] = [
  { action: 'provide-service', allowedIn: ['registering'] },
  { action: 'provide-kernel-service', allowedIn: ['created', 'registering'] },
  { action: 'get-service', allowedIn: ['registering', 'starting', 'running', 'stopping'] },
  { action: 'declare-extension-point', allowedIn: ['registering'] },
  { action: 'declare-kernel-extension-point', allowedIn: ['created', 'registering'] },
  { action: 'contribute-to-extension-point', allowedIn: ['registering'] },
  { action: 'read-contributions', allowedIn: ['starting', 'running', 'stopping'] },
  { action: 'subscribe-to-event', allowedIn: ['registering', 'starting'] },
  { action: 'publish-event', allowedIn: ['starting', 'running', 'stopping'] }
]

interface IActionInState {
  readonly action: TKernelAction
  readonly state: TKernelState
}

const allowedActions: readonly IActionInState[] = actionStates.flatMap(({ action, allowedIn }) =>
  allowedIn.map((state) => ({ action, state }))
)

const rejectedActions: readonly IActionInState[] = actionStates.flatMap(({ action, allowedIn }) =>
  states.filter((state) => !allowedIn.includes(state)).map((state) => ({ action, state }))
)

function holderIn(state: TKernelState): IKernelStateHolder {
  const holder = createKernelStateHolder()
  for (const next of pathsToStates[state]) {
    holder.transitionTo(next)
  }
  return holder
}

describe('createKernelStateHolder', () => {
  describe('states', () => {
    it('starts a new state holder in the created state', () => {
      const holder = createKernelStateHolder()

      expect(holder.getState()).toBe('created')
    })

    it('keeps the state of each holder separate', () => {
      const first = createKernelStateHolder()
      const second = createKernelStateHolder()

      first.transitionTo('registering')

      expect(second.getState()).toBe('created')
    })

    it('goes through the whole lifecycle from created to stopped', () => {
      const holder = createKernelStateHolder()

      holder.transitionTo('registering')
      holder.transitionTo('starting')
      holder.transitionTo('running')
      holder.transitionTo('stopping')
      holder.transitionTo('stopped')

      expect(holder.getState()).toBe('stopped')
    })

    it('goes through a rollback from registering through stopping to failed', () => {
      const holder = createKernelStateHolder()

      holder.transitionTo('registering')
      holder.transitionTo('stopping')
      holder.transitionTo('failed')

      expect(holder.getState()).toBe('failed')
    })
  })

  describe('allowed transitions', () => {
    it.each(allowedTransitions)('moves from $from to $to', ({ from, to }) => {
      const holder = holderIn(from)

      holder.transitionTo(to)

      expect(holder.getState()).toBe(to)
    })
  })

  describe('rejected transitions', () => {
    it.each(rejectedTransitions)(
      'rejects the transition from $from to $to with INVALID_STATE',
      ({ from, to }) => {
        const holder = holderIn(from)

        const error = captureError(() => holder.transitionTo(to))

        expect(isKernelError(error, 'INVALID_STATE')).toBe(true)
      }
    )

    it.each(rejectedTransitions)(
      'keeps the $from state when the transition to $to is rejected',
      ({ from, to }) => {
        const holder = holderIn(from)

        captureError(() => holder.transitionTo(to))

        expect(holder.getState()).toBe(from)
      }
    )

    it('rejects moving back from starting to registering with INVALID_STATE', () => {
      const holder = holderIn('starting')

      const error = captureError(() => holder.transitionTo('registering'))

      expect(isKernelError(error, 'INVALID_STATE')).toBe(true)
    })

    it('rejects skipping from created to starting with INVALID_STATE', () => {
      const holder = holderIn('created')

      const error = captureError(() => holder.transitionTo('starting'))

      expect(isKernelError(error, 'INVALID_STATE')).toBe(true)
    })

    it.each(states)('rejects leaving the stopped state for %s with INVALID_STATE', (to) => {
      const holder = holderIn('stopped')

      const error = captureError(() => holder.transitionTo(to))

      expect(isKernelError(error, 'INVALID_STATE')).toBe(true)
    })

    it.each(states)('rejects leaving the failed state for %s with INVALID_STATE', (to) => {
      const holder = holderIn('failed')

      const error = captureError(() => holder.transitionTo(to))

      expect(isKernelError(error, 'INVALID_STATE')).toBe(true)
    })

    it('rejects failing from the running state with INVALID_STATE', () => {
      const holder = holderIn('running')

      const error = captureError(() => holder.transitionTo('failed'))

      expect(isKernelError(error, 'INVALID_STATE')).toBe(true)
    })
  })

  describe('states of actions', () => {
    it.each(allowedActions)('allows $action in the $state state', ({ action, state }) => {
      const holder = holderIn(state)

      expect(() => holder.assertActionAllowed(action)).not.toThrow()
    })

    it.each(rejectedActions)(
      'rejects $action in the $state state with INVALID_STATE',
      ({ action, state }) => {
        const holder = holderIn(state)

        const error = captureError(() => holder.assertActionAllowed(action))

        expect(isKernelError(error, 'INVALID_STATE')).toBe(true)
      }
    )

    it('does not change the state when an action is checked', () => {
      const holder = holderIn('registering')

      holder.assertActionAllowed('provide-service')

      expect(holder.getState()).toBe('registering')
    })

    it('does not change the state when an action is rejected', () => {
      const holder = holderIn('running')

      captureError(() => holder.assertActionAllowed('provide-service'))

      expect(holder.getState()).toBe('running')
    })
  })
})
