import { describe, expect, it } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { expectKernelError } from '../../test/fixtures/expect-kernel-error.js'
import {
  moveStateHolderFromRegisteringTo,
  moveStateHolderTo
} from '../../test/fixtures/kernel-fixture.js'
import type { ILogRecord } from '../../test/fixtures/recording-logger.js'
import { createRecordingLogger } from '../../test/fixtures/recording-logger.js'
import { isKernelError } from '../errors/errors.js'
import type { IEventBus } from '../event-bus/event-bus.js'
import { createEventBus } from '../event-bus/event-bus.js'
import { createExtensionPointRegistry } from '../extension-point/extension-point.js'
import type { IKernelStateHolder } from '../kernel-state/kernel-state.js'
import { createKernelStateHolder } from '../kernel-state/kernel-state.js'
import { createEventKey, createExtensionPointKey, createServiceKey } from '../keys/keys.js'
import type { IModuleManifest } from '../module-definition/module-definition.js'
import { defineModule } from '../module-definition/module-definition.js'
import type { IServiceRegistry } from '../service-registry/service-registry.js'
import { createServiceRegistry } from '../service-registry/service-registry.js'

import type { IModuleContext, IModuleContextOptions, TContextExtension } from './module-context.js'
import { createModuleContext } from './module-context.js'

interface IUsersService {
  readonly findName: (userId: string) => string
}

interface IMenuItem {
  readonly title: string
}

interface IInvoicePaid {
  readonly invoiceId: string
}

interface IHttpServer {
  readonly route: (path: string) => void
}

type TBaseContextOptions = Omit<IModuleContextOptions<object>, 'contextExtension'>

interface ITestKernel {
  readonly stateHolder: IKernelStateHolder
  readonly serviceRegistry: IServiceRegistry
  readonly eventBus: IEventBus
  readonly records: readonly ILogRecord[]
  readonly createContextOptions: (manifest: IModuleManifest) => TBaseContextOptions
  readonly createContext: (manifest: IModuleManifest) => IModuleContext
}

const baseContextFields: readonly (keyof IModuleContext)[] = [
  'moduleId',
  'manifest',
  'services',
  'extensionPoints',
  'eventBus',
  'logger'
]

const usersServiceKey = createServiceKey<IUsersService>('users.repository')
const kernelClockKey = createServiceKey<() => number>('kernel.clock')
const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
const invoicePaidKey = createEventKey<IInvoicePaid>('billing.invoice-paid')

const usersManifest = createManifest('users')
const billingManifest = createManifest('billing', 'users')
const shellManifest = createManifest('shell')
const menuManifest = createManifest('menu', 'shell')
const notificationsManifest = createManifest('notifications', 'billing')
const auditManifest = createManifest('audit')

function createManifest(moduleId: string, ...dependsOn: string[]): IModuleManifest {
  return { id: moduleId, version: '1.0.0', dependsOn }
}

function createTestKernel(): ITestKernel {
  const stateHolder = createKernelStateHolder()
  moveStateHolderTo(stateHolder, 'registering')
  const { logger, records } = createRecordingLogger()
  const serviceRegistry = createServiceRegistry({ stateHolder })
  const extensionPointRegistry = createExtensionPointRegistry({ stateHolder })
  const eventBus = createEventBus({ stateHolder, logger })
  const createContextOptions = (manifest: IModuleManifest): TBaseContextOptions => ({
    manifest,
    serviceRegistry,
    extensionPointRegistry,
    eventBus,
    logger
  })
  const createContext = (manifest: IModuleManifest): IModuleContext =>
    createModuleContext(createContextOptions(manifest))
  return { stateHolder, serviceRegistry, eventBus, records, createContextOptions, createContext }
}

function createUsersService(): IUsersService {
  return { findName: (userId) => `user ${userId}` }
}

function createHttpServer(): IHttpServer {
  return { route: () => {} }
}

class DatabaseContext {
  readonly databaseName = 'billing'

  describeDatabase(): string {
    return `database ${this.databaseName}`
  }
}

function createFieldsWithoutPrototype(): { readonly databaseName: string } {
  return Object.assign(Object.create(null) as object, { databaseName: 'billing' })
}

describe('createModuleContext', () => {
  describe('base fields', () => {
    it('contains the module id', () => {
      const { createContext } = createTestKernel()

      const context = createContext(billingManifest)

      expect(context.moduleId).toBe('billing')
    })

    it('contains the manifest of the module', () => {
      const { createContext } = createTestKernel()

      const context = createContext(billingManifest)

      expect(context.manifest).toStrictEqual({
        id: 'billing',
        version: '1.0.0',
        dependsOn: ['users']
      })
    })

    it('contains only the manifest fields when it is given a module definition', () => {
      const { createContext } = createTestKernel()
      const definition = defineModule({
        id: 'billing',
        version: '2.1.0',
        dependsOn: ['users'],
        register: () => {},
        start: () => {},
        stop: () => {}
      })

      const context = createContext(definition)

      expect(context.manifest).toStrictEqual({
        id: 'billing',
        version: '2.1.0',
        dependsOn: ['users']
      })
    })

    it('freezes the manifest', () => {
      const { createContext } = createTestKernel()

      const context = createContext(createManifest('billing', 'users'))

      expect(Object.isFrozen(context.manifest)).toBe(true)
      expect(Object.isFrozen(context.manifest.dependsOn)).toBe(true)
    })

    it('is not affected by later changes to the manifest passed in', () => {
      const { createContext } = createTestKernel()
      const dependsOn = ['users']
      const context = createContext({ id: 'billing', version: '1.0.0', dependsOn })

      dependsOn.push('shell')

      expect(context.manifest.dependsOn).toEqual(['users'])
    })

    it('has exactly the base fields when there is no context extension', () => {
      const { createContext } = createTestKernel()

      const context = createContext(billingManifest)

      expect(Object.keys(context).sort()).toEqual([...baseContextFields].sort())
    })

    it('is frozen', () => {
      const { createContext } = createTestKernel()

      const context = createContext(billingManifest)

      expect(Object.isFrozen(context)).toBe(true)
    })
  })

  describe('services', () => {
    it('lets the module provide a service under its own key', () => {
      const { createContext } = createTestKernel()
      const users = createContext(usersManifest)
      const usersService = createUsersService()

      users.services.provide(usersServiceKey, usersService)

      expect(users.services.get(usersServiceKey)).toBe(usersService)
    })

    it('gives a module the service provided through the context of its dependency', () => {
      const { createContext } = createTestKernel()
      const users = createContext(usersManifest)
      const billing = createContext(billingManifest)
      const usersService = createUsersService()
      users.services.provide(usersServiceKey, usersService)

      const service = billing.services.get(usersServiceKey)

      expect(service).toBe(usersService)
    })

    it('gives a module a kernel service provided by the host', () => {
      const { serviceRegistry, createContext } = createTestKernel()
      const clock = (): number => 42
      serviceRegistry.provideKernelService(kernelClockKey, clock)
      const audit = createContext(auditManifest)

      const service = audit.services.get(kernelClockKey)

      expect(service).toBe(clock)
    })

    it('provides services on behalf of its module', () => {
      const { createContext } = createTestKernel()
      const billing = createContext(billingManifest)

      const error = captureError(() => {
        billing.services.provide(usersServiceKey, createUsersService())
      })

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('billing')
    })

    it('gets services with the dependencies of its module', () => {
      const { createContext } = createTestKernel()
      createContext(usersManifest).services.provide(usersServiceKey, createUsersService())
      const audit = createContext(auditManifest)

      const error = captureError(() => audit.services.get(usersServiceKey))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('audit')
    })

    it('grants no access through a transitive dependency', () => {
      const { createContext } = createTestKernel()
      createContext(usersManifest).services.provide(usersServiceKey, createUsersService())
      const notifications = createContext(notificationsManifest)

      const error = captureError(() => notifications.services.get(usersServiceKey))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('notifications')
    })
  })

  describe('extension points', () => {
    it('lets the owner read the contributions added through the contexts of its dependents', () => {
      const { stateHolder, createContext } = createTestKernel()
      const shell = createContext(shellManifest)
      const menu = createContext(menuManifest)
      const usersItem: IMenuItem = { title: 'Users' }
      shell.extensionPoints.declare(menuKey)
      menu.extensionPoints.contribute(menuKey, usersItem)
      moveStateHolderFromRegisteringTo(stateHolder, 'starting')

      const contributions = shell.extensionPoints.read(menuKey)

      expect(contributions).toStrictEqual([{ moduleId: 'menu', contribution: usersItem }])
    })

    it('declares extension points on behalf of its module', () => {
      const { createContext } = createTestKernel()
      const menu = createContext(menuManifest)

      const error = captureError(() => {
        menu.extensionPoints.declare(menuKey)
      })

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('menu')
    })

    it('contributes with the dependencies of its module', () => {
      const { createContext } = createTestKernel()
      createContext(shellManifest).extensionPoints.declare(menuKey)
      const audit = createContext(auditManifest)

      const error = captureError(() => {
        audit.extensionPoints.contribute(menuKey, { title: 'Audit' })
      })

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('audit')
    })
  })

  describe('event bus', () => {
    it('delivers an event published by the owner to a handler subscribed by a dependent', async () => {
      const { stateHolder, createContext } = createTestKernel()
      const billing = createContext(billingManifest)
      const notifications = createContext(notificationsManifest)
      const payloads: IInvoicePaid[] = []
      notifications.eventBus.subscribe(invoicePaidKey, (payload) => {
        payloads.push(payload)
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'starting')

      await billing.eventBus.publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(payloads).toStrictEqual([{ invoiceId: 'inv-1' }])
    })

    it('publishes events on behalf of its module', async () => {
      const { stateHolder, createContext } = createTestKernel()
      const notifications = createContext(notificationsManifest)
      moveStateHolderFromRegisteringTo(stateHolder, 'starting')

      const publishing = notifications.eventBus.publish(invoicePaidKey, { invoiceId: 'inv-1' })

      await expect(publishing).rejects.toSatisfy((error: unknown) =>
        isKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      )
      await expect(publishing).rejects.toHaveProperty('moduleId', 'notifications')
    })

    it('subscribes with the dependencies of its module', () => {
      const { createContext } = createTestKernel()
      const audit = createContext(auditManifest)

      const error = captureError(() => audit.eventBus.subscribe(invoicePaidKey, () => {}))

      expectKernelError(error, 'EVENT_ACCESS_DENIED')
      expect(error.moduleId).toBe('audit')
    })

    it('records subscriptions under the id of its module', async () => {
      const { stateHolder, eventBus, createContext } = createTestKernel()
      const billing = createContext(billingManifest)
      const notifications = createContext(notificationsManifest)
      const payloads: IInvoicePaid[] = []
      notifications.eventBus.subscribe(invoicePaidKey, (payload) => {
        payloads.push(payload)
      })
      moveStateHolderFromRegisteringTo(stateHolder, 'starting')
      eventBus.unsubscribeModuleHandlers('notifications')

      await billing.eventBus.publish(invoicePaidKey, { invoiceId: 'inv-1' })

      expect(payloads).toStrictEqual([])
    })
  })

  describe('logger', () => {
    it('writes records to the kernel logger with the module id', () => {
      const { records, createContext } = createTestKernel()
      const billing = createContext(billingManifest)

      billing.logger.info('invoice paid', { invoiceId: 'inv-1' })

      expect(records).toStrictEqual([
        {
          level: 'info',
          message: 'invoice paid',
          fields: { invoiceId: 'inv-1', moduleId: 'billing' }
        }
      ])
    })

    it('does not let a moduleId field passed by the module replace its module id', () => {
      const { records, createContext } = createTestKernel()
      const billing = createContext(billingManifest)

      billing.logger.warn('invoice overdue', { moduleId: 'users' })

      expect(records[0]?.fields).toStrictEqual({ moduleId: 'billing' })
    })

    it('gives each module a logger with its own module id', () => {
      const { records, createContext } = createTestKernel()
      const billing = createContext(billingManifest)
      const users = createContext(usersManifest)

      billing.logger.info('from billing')
      users.logger.info('from users')

      expect(records.map((record) => record.fields)).toStrictEqual([
        { moduleId: 'billing' },
        { moduleId: 'users' }
      ])
    })
  })

  describe('context extension', () => {
    it('passes the manifest of the module to the context extension', () => {
      const { createContextOptions } = createTestKernel()
      const manifests: IModuleManifest[] = []

      createModuleContext({
        ...createContextOptions(billingManifest),
        contextExtension: (manifest) => {
          manifests.push(manifest)
          return {}
        }
      })

      expect(manifests).toHaveLength(1)
      expect(manifests[0]).toEqual({ id: 'billing', version: '1.0.0', dependsOn: ['users'] })
    })

    it('adds the fields returned by the context extension to the context', () => {
      const { createContextOptions } = createTestKernel()
      const http = createHttpServer()

      const context = createModuleContext({
        ...createContextOptions(billingManifest),
        contextExtension: () => ({ http, databaseName: 'billing' })
      })

      expect(context.http).toBe(http)
      expect(context.databaseName).toBe('billing')
    })

    it('keeps the base fields next to the fields of the context extension', () => {
      const { createContextOptions } = createTestKernel()

      const context = createModuleContext({
        ...createContextOptions(billingManifest),
        contextExtension: () => ({ http: createHttpServer() })
      })

      expect(Object.keys(context).sort()).toEqual([...baseContextFields, 'http'].sort())
      expect(context.moduleId).toBe('billing')
    })

    it('builds the fields of the context extension for each module', () => {
      const { createContextOptions } = createTestKernel()
      const contextExtension = (manifest: IModuleManifest) => ({
        databaseName: `${manifest.id}-database`
      })

      const billing = createModuleContext({
        ...createContextOptions(billingManifest),
        contextExtension
      })
      const users = createModuleContext({
        ...createContextOptions(usersManifest),
        contextExtension
      })

      expect(billing.databaseName).toBe('billing-database')
      expect(users.databaseName).toBe('users-database')
    })

    it('freezes a context with the fields of the context extension', () => {
      const { createContextOptions } = createTestKernel()

      const context = createModuleContext({
        ...createContextOptions(billingManifest),
        contextExtension: () => ({ http: createHttpServer() })
      })

      expect(Object.isFrozen(context)).toBe(true)
    })

    it.each(baseContextFields)(
      'rejects a context extension that returns the base field %s',
      (field) => {
        const { createContextOptions } = createTestKernel()
        const contextExtension: TContextExtension<Readonly<Record<string, unknown>>> = () => ({
          [field]: 'overridden'
        })

        const error = captureError(() =>
          createModuleContext({ ...createContextOptions(billingManifest), contextExtension })
        )

        expectKernelError(error, 'DUPLICATE_CONTEXT_FIELD')
        expect(error.moduleId).toBe('billing')
      }
    )

    it('rejects a context extension that returns a base field with an undefined value', () => {
      const { createContextOptions } = createTestKernel()
      const contextExtension: TContextExtension<Readonly<Record<string, unknown>>> = () => ({
        logger: undefined
      })

      const error = captureError(() =>
        createModuleContext({ ...createContextOptions(billingManifest), contextExtension })
      )

      expectKernelError(error, 'DUPLICATE_CONTEXT_FIELD')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects a context extension that returns a class instance with INVALID_CONTEXT_EXTENSION carrying the module id', () => {
      const { createContextOptions } = createTestKernel()

      const error = captureError(() =>
        createModuleContext({
          ...createContextOptions(billingManifest),
          contextExtension: () => new DatabaseContext()
        })
      )

      expectKernelError(error, 'INVALID_CONTEXT_EXTENSION')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects a context extension that returns an array with INVALID_CONTEXT_EXTENSION', () => {
      const { createContextOptions } = createTestKernel()

      const error = captureError(() =>
        createModuleContext({
          ...createContextOptions(billingManifest),
          contextExtension: () => [createHttpServer()]
        })
      )

      expectKernelError(error, 'INVALID_CONTEXT_EXTENSION')
    })

    it('rejects a context extension that returns a field with a getter with INVALID_CONTEXT_EXTENSION carrying the module id', () => {
      const { createContextOptions } = createTestKernel()

      const error = captureError(() =>
        createModuleContext({
          ...createContextOptions(billingManifest),
          contextExtension: () => ({
            get databaseName(): string {
              return 'billing'
            }
          })
        })
      )

      expectKernelError(error, 'INVALID_CONTEXT_EXTENSION')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects a context extension that returns a non-enumerable field with INVALID_CONTEXT_EXTENSION', () => {
      const { createContextOptions } = createTestKernel()

      const error = captureError(() =>
        createModuleContext({
          ...createContextOptions(billingManifest),
          contextExtension: () =>
            Object.defineProperty({}, 'databaseName', { value: 'billing', enumerable: false })
        })
      )

      expectKernelError(error, 'INVALID_CONTEXT_EXTENSION')
    })

    it('adds the fields of a context extension that returns an object without a prototype', () => {
      const { createContextOptions } = createTestKernel()

      const context = createModuleContext({
        ...createContextOptions(billingManifest),
        contextExtension: createFieldsWithoutPrototype
      })

      expect(context.databaseName).toBe('billing')
    })

    it('keeps a class instance held in a field of the context extension as it is', () => {
      const { createContextOptions } = createTestKernel()
      const database = new DatabaseContext()

      const context = createModuleContext({
        ...createContextOptions(billingManifest),
        contextExtension: () => ({ database })
      })

      expect(context.database).toBe(database)
      expect(context.database.describeDatabase()).toBe('database billing')
    })
  })
})
