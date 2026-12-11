import { afterEach, describe, expect, it, vi } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { expectKernelError } from '../../test/fixtures/expect-kernel-error.js'
import { installFailingConsole, installFakeConsole } from '../../test/fixtures/fake-console.js'
import {
  createActingModule,
  moveStateHolderFromRegisteringTo,
  moveStateHolderTo
} from '../../test/fixtures/kernel-fixture.js'
import type { ILogRecord } from '../../test/fixtures/recording-logger.js'
import { createRecordingLogger } from '../../test/fixtures/recording-logger.js'
import { isKernelError } from '../errors/errors.js'
import type { IKernelStateHolder, TKernelState } from '../kernel-state/kernel-state.js'
import { createKernelStateHolder } from '../kernel-state/kernel-state.js'
import { createEventKey } from '../keys/keys.js'
import type { ILogger } from '../logger/logger.js'

import type { IEventBus } from './event-bus.js'
import { createEventBus } from './event-bus.js'

interface IInvoicePaid {
  readonly invoiceId: string
}

interface IKernelStarted {
  readonly moduleCount: number
}

interface ITestEventBus {
  readonly eventBus: IEventBus
  readonly stateHolder: IKernelStateHolder
  readonly records: readonly ILogRecord[]
}

interface IDeferred {
  readonly promise: Promise<void>
  readonly resolve: () => void
}

const invoicePaidKey = createEventKey<IInvoicePaid>('billing.invoice-paid')
const invoiceRefundedKey = createEventKey<IInvoicePaid>('billing.invoice-refunded')
const userCreatedKey = createEventKey<string>('users.user-created')
const kernelStartedKey = createEventKey<IKernelStarted>('kernel.started')

const billing = createActingModule('billing', 'users')
const notifications = createActingModule('notifications', 'billing')
const audit = createActingModule('audit', 'billing')
const users = createActingModule('users')
const shell = createActingModule('shell')
const app = createActingModule('app', 'notifications')

function createTestEventBus(state: TKernelState = 'registering'): ITestEventBus {
  const stateHolder = createKernelStateHolder()
  moveStateHolderTo(stateHolder, state)
  const { logger, records } = createRecordingLogger()
  const eventBus = createEventBus({ stateHolder, logger })
  return { eventBus, stateHolder, records }
}

function createEventBusWithFailingLogger(loggerError: Error): Omit<ITestEventBus, 'records'> {
  const stateHolder = createKernelStateHolder()
  moveStateHolderTo(stateHolder, 'registering')
  const failLogging = (): never => {
    throw loggerError
  }
  const logger: ILogger = {
    debug: failLogging,
    info: failLogging,
    warn: failLogging,
    error: failLogging
  }
  return { eventBus: createEventBus({ stateHolder, logger }), stateHolder }
}

function createDeferred(): IDeferred {
  let resolve: () => void = () => {}
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

async function flushMicrotasks(): Promise<void> {
  for (let turn = 0; turn < 20; turn += 1) {
    await Promise.resolve()
  }
}

function findErrorRecords(records: readonly ILogRecord[]): readonly ILogRecord[] {
  return records.filter((record) => record.level === 'error')
}

describe('createEventBus', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('delivery', () => {
    it('delivers the payload to a subscriber that depends on the owner', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const payloads: IInvoicePaid[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, (payload) => {
        payloads.push(payload)
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      const payload = { invoiceId: 'inv-1' }

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, payload)

      expect(payloads).toHaveLength(1)
      expect(payloads[0]).toBe(payload)
    })

    it('calls handlers in subscription order', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      const notificationsEventBus = eventBus.createModuleEventBus(notifications)
      notificationsEventBus.subscribe(invoicePaidKey, () => {
        calls.push('notifications-1')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, () => {
        calls.push('audit')
      })
      notificationsEventBus.subscribe(invoicePaidKey, () => {
        calls.push('notifications-2')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual(['notifications-1', 'audit', 'notifications-2'])
    })

    it('delivers an event to a handler of the owner itself', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const billingEventBus = eventBus.createModuleEventBus(billing)
      const payloads: IInvoicePaid[] = []
      billingEventBus.subscribe(invoicePaidKey, (payload) => {
        payloads.push(payload)
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await billingEventBus.publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(payloads).toEqual([{ invoiceId: 'inv-1' }])
    })

    it('does not call handlers subscribed to another event', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoiceRefundedKey, () => {
        calls.push('refunded')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual([])
    })

    it('delivers an event subscribed to in the starting state', async () => {
      const { eventBus, stateHolder } = createTestEventBus('starting')
      const payloads: IInvoicePaid[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, (payload) => {
        payloads.push(payload)
      })
      stateHolder.transitionTo('running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(payloads).toEqual([{ invoiceId: 'inv-1' }])
    })

    it.each(['starting', 'running'] as const)('publishes in the %s state', async (state) => {
      const { eventBus, stateHolder } = createTestEventBus()
      const payloads: IInvoicePaid[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, (payload) => {
        payloads.push(payload)
      })
      moveStateHolderFromRegisteringTo(stateHolder, state)

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(payloads).toEqual([{ invoiceId: 'inv-1' }])
    })

    it('completes publishing only after an asynchronous handler has finished', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const deferred = createDeferred()
      let isHandlerFinished = false
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        await deferred.promise
        isHandlerFinished = true
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      let isPublished = false

      const publishing = eventBus
        .createModuleEventBus(billing)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })
        .then(() => {
          isPublished = true
        })
      await flushMicrotasks()
      const isPublishedBeforeHandlerFinished = isPublished
      deferred.resolve()
      await publishing

      expect(isPublishedBeforeHandlerFinished).toBe(false)
      expect(isHandlerFinished).toBe(true)
    })

    it('completes publishing only after every asynchronous handler has finished', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const firstDeferred = createDeferred()
      const secondDeferred = createDeferred()
      const finishedHandlers: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        await firstDeferred.promise
        finishedHandlers.push('notifications')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, async () => {
        await secondDeferred.promise
        finishedHandlers.push('audit')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      let isPublished = false

      const publishing = eventBus
        .createModuleEventBus(billing)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })
        .then(() => {
          isPublished = true
        })
      firstDeferred.resolve()
      await flushMicrotasks()
      const isPublishedBeforeLastHandlerFinished = isPublished
      secondDeferred.resolve()
      await publishing

      expect(isPublishedBeforeLastHandlerFinished).toBe(false)
      expect(finishedHandlers).toEqual(['notifications', 'audit'])
    })

    it('completes publishing successfully when there are no subscribers', async () => {
      const { eventBus } = createTestEventBus('running')

      await expect(
        eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).resolves.toBeUndefined()
    })
  })

  describe('handler errors', () => {
    it('calls the remaining handlers when a handler throws', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        calls.push('notifications')
        throw new Error('notifications failed')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, () => {
        calls.push('audit')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual(['notifications', 'audit'])
    })

    it('calls the remaining handlers when a handler returns a rejected promise', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        calls.push('notifications')
        throw new Error('notifications failed')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, () => {
        calls.push('audit')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual(['notifications', 'audit'])
    })

    it('completes publishing successfully when a handler throws', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw new Error('notifications failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await expect(
        eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).resolves.toBeUndefined()
    })

    it('completes publishing successfully when a handler returns a rejected promise', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        throw new Error('notifications failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await expect(
        eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).resolves.toBeUndefined()
    })

    it('logs an error of a throwing handler with the event key id and the subscriber module id', async () => {
      const { eventBus, stateHolder, records } = createTestEventBus()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw new Error('notifications failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      const errorRecords = findErrorRecords(records)
      expect(errorRecords).toHaveLength(1)
      expect(errorRecords[0]?.fields).toMatchObject({
        keyId: 'billing.invoice-paid',
        moduleId: 'notifications'
      })
    })

    it('logs the error thrown by a handler as the cause', async () => {
      const { eventBus, stateHolder, records } = createTestEventBus()
      const handlerError = new Error('notifications failed')
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw handlerError
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(findErrorRecords(records)[0]?.fields?.['cause']).toBe(handlerError)
    })

    it('logs a rejection of a handler with the event key id and the subscriber module id', async () => {
      const { eventBus, stateHolder, records } = createTestEventBus()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        throw new Error('notifications failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      const errorRecords = findErrorRecords(records)
      expect(errorRecords).toHaveLength(1)
      expect(errorRecords[0]?.fields).toMatchObject({
        keyId: 'billing.invoice-paid',
        moduleId: 'notifications'
      })
    })

    it('logs the rejection reason of a handler as the cause', async () => {
      const { eventBus, stateHolder, records } = createTestEventBus()
      const handlerError = new Error('notifications failed')
      eventBus
        .createModuleEventBus(notifications)
        .subscribe(invoicePaidKey, () => Promise.reject(handlerError))
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(findErrorRecords(records)[0]?.fields?.['cause']).toBe(handlerError)
    })

    it('logs one error record for each failing handler with its subscriber module id', async () => {
      const { eventBus, stateHolder, records } = createTestEventBus()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw new Error('notifications failed')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, async () => {
        throw new Error('audit failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      const moduleIds = findErrorRecords(records).map((record) => record.fields?.['moduleId'])
      expect([...moduleIds].sort()).toEqual(['audit', 'notifications'])
    })

    it('logs nothing at the error level when every handler succeeds', async () => {
      const { eventBus, stateHolder, records } = createTestEventBus()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {})
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(findErrorRecords(records)).toEqual([])
    })
  })

  describe('logger failures', () => {
    it('completes publishing successfully when the logger fails to record a handler error', async () => {
      installFakeConsole()
      const { eventBus, stateHolder } = createEventBusWithFailingLogger(
        new Error('log transport is down')
      )
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw new Error('notifications failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await expect(
        eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).resolves.toBeUndefined()
    })

    it('completes publishing only after the other handlers have finished when the logger fails', async () => {
      installFakeConsole()
      const { eventBus, stateHolder } = createEventBusWithFailingLogger(
        new Error('log transport is down')
      )
      const auditReleased = createDeferred()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw new Error('notifications failed')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, async () => {
        await auditReleased.promise
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      let isPublishingCompleted = false

      const publishing = eventBus
        .createModuleEventBus(billing)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })
        .then(() => {
          isPublishingCompleted = true
        })
      await flushMicrotasks()
      const isCompletedWhileAuditRuns = isPublishingCompleted
      auditReleased.resolve()
      await publishing

      expect(isCompletedWhileAuditRuns).toBe(false)
      expect(isPublishingCompleted).toBe(true)
    })

    it('writes the handler error and the logger error to the console when the logger fails', async () => {
      const consoleCalls = installFakeConsole()
      const loggerError = new Error('log transport is down')
      const handlerError = new Error('notifications failed')
      const { eventBus, stateHolder } = createEventBusWithFailingLogger(loggerError)
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw handlerError
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(consoleCalls).toEqual([
        {
          level: 'error',
          values: [
            expect.any(String),
            {
              moduleId: 'notifications',
              keyId: 'billing.invoice-paid',
              cause: handlerError,
              loggerError
            }
          ]
        }
      ])
    })

    it('completes publishing successfully when both the logger and the console fail', async () => {
      installFailingConsole()
      const { eventBus, stateHolder } = createEventBusWithFailingLogger(
        new Error('log transport is down')
      )
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        throw new Error('notifications failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await expect(
        eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).resolves.toBeUndefined()
    })
  })

  describe('rejections', () => {
    it('rejects publishing an event of a dependency with KEY_NAMESPACE_MISMATCH', async () => {
      const { eventBus } = createTestEventBus('running')

      await expect(
        eventBus.createModuleEventBus(notifications).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'KEY_NAMESPACE_MISMATCH'))
    })

    it('puts the publishing module id on the KEY_NAMESPACE_MISMATCH error', async () => {
      const { eventBus } = createTestEventBus('running')

      const publishing = eventBus
        .createModuleEventBus(notifications)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })

      await expect(publishing).rejects.toSatisfy((error: unknown) =>
        isKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      )
      await expect(publishing).rejects.toHaveProperty('moduleId', 'notifications')
    })

    it('rejects publishing an event of an unrelated module with KEY_NAMESPACE_MISMATCH', async () => {
      const { eventBus } = createTestEventBus('running')

      await expect(
        eventBus.createModuleEventBus(shell).publish(userCreatedKey, 'user-1')
      ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'KEY_NAMESPACE_MISMATCH'))
    })

    it("does not call handlers when publishing someone else's event is rejected", async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, () => {
        calls.push('audit')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await expect(
        eventBus.createModuleEventBus(notifications).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'KEY_NAMESPACE_MISMATCH'))
      expect(calls).toEqual([])
    })

    it('rejects subscribing without a dependency on the owner with EVENT_ACCESS_DENIED', () => {
      const { eventBus } = createTestEventBus()

      const error = captureError(() =>
        eventBus.createModuleEventBus(shell).subscribe(invoicePaidKey, () => {})
      )

      expectKernelError(error, 'EVENT_ACCESS_DENIED')
      expect(error.moduleId).toBe('shell')
    })

    it('rejects subscribing to an event of a transitive dependency with EVENT_ACCESS_DENIED', () => {
      const { eventBus } = createTestEventBus()

      const error = captureError(() =>
        eventBus.createModuleEventBus(app).subscribe(invoicePaidKey, () => {})
      )

      expectKernelError(error, 'EVENT_ACCESS_DENIED')
      expect(error.moduleId).toBe('app')
    })

    it('rejects subscribing by a module the owner depends on with EVENT_ACCESS_DENIED', () => {
      const { eventBus } = createTestEventBus()

      const error = captureError(() =>
        eventBus.createModuleEventBus(users).subscribe(invoicePaidKey, () => {})
      )

      expectKernelError(error, 'EVENT_ACCESS_DENIED')
      expect(error.moduleId).toBe('users')
    })

    it('keeps the dependencies of a module event bus from changes to the passed module', () => {
      const { eventBus } = createTestEventBus()
      const dependsOn: string[] = []
      const shellEventBus = eventBus.createModuleEventBus({ id: 'shell', dependsOn })

      dependsOn.push('billing')
      const error = captureError(() => shellEventBus.subscribe(invoicePaidKey, () => {}))

      expectKernelError(error, 'EVENT_ACCESS_DENIED')
      expect(error.moduleId).toBe('shell')
    })

    it('keeps the module id of a module event bus from changes to the passed module', async () => {
      const { eventBus } = createTestEventBus('running')
      const module = { id: 'shell', dependsOn: [] }
      const shellEventBus = eventBus.createModuleEventBus(module)

      module.id = 'billing'
      const publishing = shellEventBus.publish(invoicePaidKey, { invoiceId: 'inv-1' })

      await expect(publishing).rejects.toSatisfy((error: unknown) =>
        isKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      )
      await expect(publishing).rejects.toHaveProperty('moduleId', 'shell')
    })

    it('does not deliver events to a handler whose subscription was rejected', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      captureError(() =>
        eventBus.createModuleEventBus(shell).subscribe(invoicePaidKey, () => {
          calls.push('shell')
        })
      )
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual([])
    })
  })

  describe('states', () => {
    it.each(['created', 'registering', 'stopping'] as const)(
      'rejects publishing in the %s state with INVALID_STATE',
      async (state) => {
        const { eventBus } = createTestEventBus(state)

        await expect(
          eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })
        ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'INVALID_STATE'))
      }
    )

    it('does not call handlers when publishing in the registering state is rejected', async () => {
      const { eventBus } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        calls.push('notifications')
      })

      await expect(
        eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })
      ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'INVALID_STATE'))
      expect(calls).toEqual([])
    })

    it.each(['created', 'running', 'stopping', 'stopped', 'failed'] as const)(
      'rejects subscribing in the %s state with INVALID_STATE',
      (state) => {
        const { eventBus } = createTestEventBus(state)

        const error = captureError(() =>
          eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {})
        )

        expectKernelError(error, 'INVALID_STATE')
      }
    )
  })

  describe('unsubscribing', () => {
    it('stops delivering events to a handler after its unsubscribe function is called', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      const unsubscribe = eventBus
        .createModuleEventBus(notifications)
        .subscribe(invoicePaidKey, () => {
          calls.push('notifications')
        })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      unsubscribe()
      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual([])
    })

    it('keeps the other handlers of the event after an unsubscribe function is called', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      const notificationsEventBus = eventBus.createModuleEventBus(notifications)
      const unsubscribe = notificationsEventBus.subscribe(invoicePaidKey, () => {
        calls.push('notifications-1')
      })
      notificationsEventBus.subscribe(invoicePaidKey, () => {
        calls.push('notifications-2')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, () => {
        calls.push('audit')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      unsubscribe()
      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual(['notifications-2', 'audit'])
    })

    it('removes every subscription of a module at once', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      const notificationsEventBus = eventBus.createModuleEventBus(notifications)
      notificationsEventBus.subscribe(invoicePaidKey, () => {
        calls.push('notifications-paid-1')
      })
      notificationsEventBus.subscribe(invoicePaidKey, () => {
        calls.push('notifications-paid-2')
      })
      notificationsEventBus.subscribe(invoiceRefundedKey, () => {
        calls.push('notifications-refunded')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      const billingEventBus = eventBus.createModuleEventBus(billing)

      eventBus.unsubscribeModuleHandlers('notifications')
      await billingEventBus.publish(invoicePaidKey, { invoiceId: 'inv-1' })
      await billingEventBus.publish(invoiceRefundedKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual([])
    })

    it('keeps the subscriptions of other modules when removing the subscriptions of a module', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {
        calls.push('notifications')
      })
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, () => {
        calls.push('audit')
      })
      eventBus.createModuleEventBus(billing).subscribe(invoicePaidKey, () => {
        calls.push('billing')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      eventBus.unsubscribeModuleHandlers('notifications')
      await eventBus.createModuleEventBus(billing).publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(calls).toEqual(['audit', 'billing'])
    })
  })

  describe('running handlers', () => {
    it('waits until the running handlers of a module have finished', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const handlerReleased = createDeferred()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        await handlerReleased.promise
        calls.push('handler finished')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      const publishing = eventBus
        .createModuleEventBus(billing)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })

      const waiting = eventBus.waitForModuleHandlers('notifications').then(() => {
        calls.push('waiting finished')
      })
      handlerReleased.resolve()
      await waiting
      await publishing

      expect(calls).toEqual(['handler finished', 'waiting finished'])
    })

    it('waits for a running handler of a module after the subscriptions of the module are removed', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const handlerReleased = createDeferred()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        await handlerReleased.promise
        calls.push('handler finished')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      const publishing = eventBus
        .createModuleEventBus(billing)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })

      eventBus.unsubscribeModuleHandlers('notifications')
      const waiting = eventBus.waitForModuleHandlers('notifications').then(() => {
        calls.push('waiting finished')
      })
      handlerReleased.resolve()
      await waiting
      await publishing

      expect(calls).toEqual(['handler finished', 'waiting finished'])
    })

    it('does not wait for the running handlers of other modules', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const auditReleased = createDeferred()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, () => {})
      eventBus.createModuleEventBus(audit).subscribe(invoicePaidKey, async () => {
        await auditReleased.promise
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      const publishing = eventBus
        .createModuleEventBus(billing)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })
      let isWaitingFinished = false

      const waiting = eventBus.waitForModuleHandlers('notifications').then(() => {
        isWaitingFinished = true
      })
      await flushMicrotasks()
      const isFinishedWhileAuditRuns = isWaitingFinished
      auditReleased.resolve()
      await waiting
      await publishing

      expect(isFinishedWhileAuditRuns).toBe(true)
    })

    it('finishes waiting at once when a module has no running handlers', async () => {
      const { eventBus } = createTestEventBus()
      let isWaitingFinished = false

      const waiting = eventBus.waitForModuleHandlers('notifications').then(() => {
        isWaitingFinished = true
      })
      await flushMicrotasks()
      const isFinishedAtOnce = isWaitingFinished
      await waiting

      expect(isFinishedAtOnce).toBe(true)
    })

    it('finishes waiting when a running handler of the module fails', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const handlerReleased = createDeferred()
      eventBus.createModuleEventBus(notifications).subscribe(invoicePaidKey, async () => {
        await handlerReleased.promise
        throw new Error('notifications handler failed')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      const publishing = eventBus
        .createModuleEventBus(billing)
        .publish(invoicePaidKey, { invoiceId: 'inv-1' })

      const waiting = eventBus.waitForModuleHandlers('notifications')
      handlerReleased.resolve()

      await expect(waiting).resolves.toBeUndefined()
      await publishing
    })
  })

  describe('kernel events', () => {
    it('delivers a kernel event published by the host to a module without dependencies', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const payloads: IKernelStarted[] = []
      eventBus.createModuleEventBus(shell).subscribe(kernelStartedKey, (payload) => {
        payloads.push(payload)
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      const payload = { moduleCount: 3 }

      await eventBus.publishKernelEvent(kernelStartedKey, payload)

      expect(payloads).toHaveLength(1)
      expect(payloads[0]).toBe(payload)
    })

    it('delivers a kernel event to every subscribed module in subscription order', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(notifications).subscribe(kernelStartedKey, () => {
        calls.push('notifications')
      })
      eventBus.createModuleEventBus(shell).subscribe(kernelStartedKey, () => {
        calls.push('shell')
      })
      eventBus.createModuleEventBus(users).subscribe(kernelStartedKey, () => {
        calls.push('users')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.publishKernelEvent(kernelStartedKey, { moduleCount: 3 })

      expect(calls).toEqual(['notifications', 'shell', 'users'])
    })

    it('completes publishing a kernel event only after an asynchronous handler has finished', async () => {
      const { eventBus, stateHolder } = createTestEventBus()
      const deferred = createDeferred()
      let isHandlerFinished = false
      eventBus.createModuleEventBus(shell).subscribe(kernelStartedKey, async () => {
        await deferred.promise
        isHandlerFinished = true
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')
      let isPublished = false

      const publishing = eventBus
        .publishKernelEvent(kernelStartedKey, { moduleCount: 3 })
        .then(() => {
          isPublished = true
        })
      await flushMicrotasks()
      const isPublishedBeforeHandlerFinished = isPublished
      deferred.resolve()
      await publishing

      expect(isPublishedBeforeHandlerFinished).toBe(false)
      expect(isHandlerFinished).toBe(true)
    })

    it('logs an error of a kernel event handler and completes publishing', async () => {
      const { eventBus, stateHolder, records } = createTestEventBus()
      const calls: string[] = []
      eventBus.createModuleEventBus(shell).subscribe(kernelStartedKey, () => {
        throw new Error('shell failed')
      })
      eventBus.createModuleEventBus(users).subscribe(kernelStartedKey, () => {
        calls.push('users')
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      await eventBus.publishKernelEvent(kernelStartedKey, { moduleCount: 3 })

      expect(calls).toEqual(['users'])
      expect(findErrorRecords(records)[0]?.fields).toMatchObject({
        keyId: 'kernel.started',
        moduleId: 'shell'
      })
    })

    it('rejects publishing a kernel event by a module with KEY_NAMESPACE_MISMATCH', async () => {
      const { eventBus } = createTestEventBus('running')

      await expect(
        eventBus.createModuleEventBus(users).publish(kernelStartedKey, { moduleCount: 3 })
      ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'KEY_NAMESPACE_MISMATCH'))
    })

    it('puts the publishing module id on the KEY_NAMESPACE_MISMATCH error of a kernel event', async () => {
      const { eventBus } = createTestEventBus('running')

      const publishing = eventBus
        .createModuleEventBus(users)
        .publish(kernelStartedKey, { moduleCount: 3 })

      await expect(publishing).rejects.toSatisfy((error: unknown) =>
        isKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      )
      await expect(publishing).rejects.toHaveProperty('moduleId', 'users')
    })

    it.each(['created', 'registering', 'stopping'] as const)(
      'rejects publishing a kernel event in the %s state with INVALID_STATE',
      async (state) => {
        const { eventBus } = createTestEventBus(state)

        await expect(
          eventBus.publishKernelEvent(kernelStartedKey, { moduleCount: 3 })
        ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'INVALID_STATE'))
      }
    )

    it('rejects publishing an event of a module as a kernel event with KEY_NAMESPACE_MISMATCH', async () => {
      const { eventBus } = createTestEventBus('running')

      await expect(
        eventBus.publishKernelEvent(invoicePaidKey, { invoiceId: 'inv-1' })
      ).rejects.toSatisfy((error: unknown) => isKernelError(error, 'KEY_NAMESPACE_MISMATCH'))
    })
  })
})
