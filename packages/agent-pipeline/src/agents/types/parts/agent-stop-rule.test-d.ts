import { describe, expectTypeOf, it } from 'vitest'

import type { TAgentStopRule } from './agent-stop-rule.types.js'

describe('TAgentStopRule', () => {
  it('accepts handlers of their phase, of the stop mode and of the scope', () => {
    expectTypeOf({
      mode: 'stop',
      effect: 'end-after-current',
      handlers: {
        execution: ['warn-before-stop'],
        closing: ['record-stop'],
        afterStop: ['retry']
      }
    } as const).toExtend<TAgentStopRule<'session'>>()
  })

  it('accepts a resume after a pause', () => {
    expectTypeOf({
      mode: 'pause',
      effect: 'end-after-current',
      handlers: { afterStop: ['resume-current'] }
    } as const).toExtend<TAgentStopRule<'session'>>()
  })

  it('rejects a resume after a stop', () => {
    expectTypeOf({
      mode: 'stop',
      effect: 'end-after-current',
      handlers: { afterStop: ['resume-current'] }
    } as const).not.toExtend<TAgentStopRule<'session'>>()
  })

  it('rejects a handler in a phase where it does not run', () => {
    expectTypeOf({
      mode: 'stop',
      effect: 'end-after-current',
      handlers: { completion: ['warn-before-stop'] }
    } as const).not.toExtend<TAgentStopRule<'session'>>()
  })

  it('rejects a handler that the scope does not allow', () => {
    expectTypeOf({
      mode: 'stop',
      effect: 'interrupt-current',
      handlers: { execution: ['warn-before-stop'] }
    } as const).not.toExtend<TAgentStopRule<'tool'>>()
  })

  it('rejects a pause on a scope without scopes inside it', () => {
    expectTypeOf({
      mode: 'pause',
      effect: 'interrupt-current',
      handlers: {}
    } as const).not.toExtend<TAgentStopRule<'tool'>>()
  })

  it('rejects an effect that the scope does not allow', () => {
    expectTypeOf({
      mode: 'stop',
      effect: 'truncate-current',
      handlers: {}
    } as const).not.toExtend<TAgentStopRule<'session'>>()
  })
})
