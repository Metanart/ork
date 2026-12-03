import { describe, expect, it } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { expectKernelError } from '../../test/fixtures/expect-kernel-error.js'
import {
  createActingModule,
  moveStateHolderFromRegisteringTo,
  moveStateHolderTo
} from '../../test/fixtures/kernel-fixture.js'
import type { TKernelState } from '../kernel-state/kernel-state.js'
import { createKernelStateHolder } from '../kernel-state/kernel-state.js'
import { createServiceKey } from '../keys/keys.js'

import { createServiceRegistry } from './service-registry.js'

interface IUsersService {
  readonly findName: (userId: string) => string
}

interface IBillingService {
  readonly charge: (amount: number) => boolean
}

interface IClock {
  readonly now: () => number
}

const statesOtherThanRegistering: readonly TKernelState[] = [
  'created',
  'starting',
  'running',
  'stopping',
  'stopped',
  'failed'
]

const statesAllowingGet: readonly TKernelState[] = [
  'registering',
  'starting',
  'running',
  'stopping'
]

const statesRejectingGet: readonly TKernelState[] = ['created', 'stopped', 'failed']

function createUsersService(): IUsersService {
  return { findName: (userId) => `user ${userId}` }
}

function createBillingService(): IBillingService {
  return { charge: (amount) => amount > 0 }
}

function createClock(): IClock {
  return { now: () => 0 }
}

function createRegisteringRegistry() {
  const stateHolder = createKernelStateHolder()
  moveStateHolderTo(stateHolder, 'registering')
  const registry = createServiceRegistry({ stateHolder })
  return { stateHolder, registry }
}

describe('createServiceRegistry', () => {
  describe('providing and obtaining', () => {
    it('gives a module depending on the owner the same object the owner provided', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const key = createServiceKey<IUsersService>('users.repository')
      const service = createUsersService()

      usersServices.provide(key, service)
      const obtained = billingServices.get(key)

      expect(obtained).toBe(service)
    })

    it('gives a module its own service', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IUsersService>('users.repository')
      const service = createUsersService()

      usersServices.provide(key, service)
      const obtained = usersServices.get(key)

      expect(obtained).toBe(service)
    })

    it('keeps services under different keys of one owner apart', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const repositoryKey = createServiceKey<IUsersService>('users.repository')
      const cacheKey = createServiceKey<IUsersService>('users.cache')
      const repository = createUsersService()
      const cache = createUsersService()

      usersServices.provide(repositoryKey, repository)
      usersServices.provide(cacheKey, cache)

      expect(usersServices.get(repositoryKey)).toBe(repository)
      expect(usersServices.get(cacheKey)).toBe(cache)
    })

    it('finds a service by key id through another key object with the same id', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const service = createUsersService()

      usersServices.provide(createServiceKey<IUsersService>('users.repository'), service)
      const obtained = billingServices.get(createServiceKey<IUsersService>('users.repository'))

      expect(obtained).toBe(service)
    })

    it('gives a module the services of every module in its dependsOn', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing'))
      const shellServices = registry.createModuleServices(
        createActingModule('shell', 'users', 'billing')
      )
      const usersKey = createServiceKey<IUsersService>('users.repository')
      const billingKey = createServiceKey<IBillingService>('billing.payments')
      const usersService = createUsersService()
      const billingService = createBillingService()

      usersServices.provide(usersKey, usersService)
      billingServices.provide(billingKey, billingService)

      expect(shellServices.get(usersKey)).toBe(usersService)
      expect(shellServices.get(billingKey)).toBe(billingService)
    })

    it.each(statesAllowingGet)('gives a provided service in the %s state', (state) => {
      const { stateHolder, registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const key = createServiceKey<IUsersService>('users.repository')
      const service = createUsersService()
      usersServices.provide(key, service)

      moveStateHolderFromRegisteringTo(stateHolder, state)
      const obtained = billingServices.get(key)

      expect(obtained).toBe(service)
    })

    it('gives a provided service to module services created after the registering state', () => {
      const { stateHolder, registry } = createRegisteringRegistry()
      const key = createServiceKey<IUsersService>('users.repository')
      const service = createUsersService()
      registry.createModuleServices(createActingModule('users')).provide(key, service)
      moveStateHolderFromRegisteringTo(stateHolder, 'running')

      const obtained = registry
        .createModuleServices(createActingModule('billing', 'users'))
        .get(key)

      expect(obtained).toBe(service)
    })

    it('keeps the services of separate registries apart', () => {
      const first = createRegisteringRegistry().registry
      const second = createRegisteringRegistry().registry
      const key = createServiceKey<IUsersService>('users.repository')
      first.createModuleServices(createActingModule('users')).provide(key, createUsersService())

      const error = captureError(() =>
        second.createModuleServices(createActingModule('users')).get(key)
      )

      expectKernelError(error, 'SERVICE_NOT_FOUND')
    })
  })

  describe('rejections', () => {
    it('rejects providing under a key of another module with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createRegisteringRegistry()
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const key = createServiceKey<IUsersService>('users.repository')

      const error = captureError(() => billingServices.provide(key, createUsersService()))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('billing')
    })

    it('does not store a service rejected with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createRegisteringRegistry()
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const key = createServiceKey<IUsersService>('users.repository')
      captureError(() => billingServices.provide(key, createUsersService()))

      const error = captureError(() => billingServices.get(key))

      expectKernelError(error, 'SERVICE_NOT_FOUND')
    })

    it('rejects providing twice under the same key with DUPLICATE_SERVICE', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IUsersService>('users.repository')
      usersServices.provide(key, createUsersService())

      const error = captureError(() => usersServices.provide(key, createUsersService()))

      expectKernelError(error, 'DUPLICATE_SERVICE')
      expect(error.moduleId).toBe('users')
    })

    it('rejects providing the same object twice under the same key with DUPLICATE_SERVICE', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IUsersService>('users.repository')
      const service = createUsersService()
      usersServices.provide(key, service)

      const error = captureError(() => usersServices.provide(key, service))

      expectKernelError(error, 'DUPLICATE_SERVICE')
    })

    it('keeps the first service after a DUPLICATE_SERVICE rejection', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IUsersService>('users.repository')
      const first = createUsersService()
      usersServices.provide(key, first)
      captureError(() => usersServices.provide(key, createUsersService()))

      const obtained = usersServices.get(key)

      expect(obtained).toBe(first)
    })

    it('rejects providing twice under the same key id through another key object', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      usersServices.provide(
        createServiceKey<IUsersService>('users.repository'),
        createUsersService()
      )

      const error = captureError(() =>
        usersServices.provide(
          createServiceKey<IUsersService>('users.repository'),
          createUsersService()
        )
      )

      expectKernelError(error, 'DUPLICATE_SERVICE')
    })

    it('rejects getting a provided service without a dependency on the owner with SERVICE_ACCESS_DENIED', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing'))
      const key = createServiceKey<IUsersService>('users.repository')
      usersServices.provide(key, createUsersService())

      const error = captureError(() => billingServices.get(key))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects getting a service that is not provided without a dependency on the owner with SERVICE_ACCESS_DENIED', () => {
      const { registry } = createRegisteringRegistry()
      const billingServices = registry.createModuleServices(createActingModule('billing'))
      const key = createServiceKey<IUsersService>('users.repository')

      const error = captureError(() => billingServices.get(key))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects getting a service of a dependent with SERVICE_ACCESS_DENIED', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const key = createServiceKey<IBillingService>('billing.payments')
      billingServices.provide(key, createBillingService())

      const error = captureError(() => usersServices.get(key))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('users')
    })

    it('rejects getting a service of a transitive dependency with SERVICE_ACCESS_DENIED', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      registry.createModuleServices(createActingModule('billing', 'users'))
      const appServices = registry.createModuleServices(createActingModule('app', 'billing'))
      const key = createServiceKey<IUsersService>('users.repository')
      usersServices.provide(key, createUsersService())

      const error = captureError(() => appServices.get(key))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('app')
    })

    it('rejects getting a service that is not provided with SERVICE_NOT_FOUND', () => {
      const { registry } = createRegisteringRegistry()
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const key = createServiceKey<IUsersService>('users.repository')

      const error = captureError(() => billingServices.get(key))

      expectKernelError(error, 'SERVICE_NOT_FOUND')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects getting an own service that is not provided with SERVICE_NOT_FOUND', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      usersServices.provide(
        createServiceKey<IUsersService>('users.repository'),
        createUsersService()
      )

      const error = captureError(() =>
        usersServices.get(createServiceKey<IUsersService>('users.cache'))
      )

      expectKernelError(error, 'SERVICE_NOT_FOUND')
      expect(error.moduleId).toBe('users')
    })

    it.each(statesOtherThanRegistering)(
      'rejects providing in the %s state with INVALID_STATE',
      (state) => {
        const stateHolder = createKernelStateHolder()
        moveStateHolderTo(stateHolder, state)
        const registry = createServiceRegistry({ stateHolder })
        const usersServices = registry.createModuleServices(createActingModule('users'))
        const key = createServiceKey<IUsersService>('users.repository')

        const error = captureError(() => usersServices.provide(key, createUsersService()))

        expectKernelError(error, 'INVALID_STATE')
      }
    )

    it('does not store a service rejected with INVALID_STATE', () => {
      const stateHolder = createKernelStateHolder()
      const registry = createServiceRegistry({ stateHolder })
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IUsersService>('users.repository')
      captureError(() => usersServices.provide(key, createUsersService()))
      stateHolder.transitionTo('registering')

      const error = captureError(() => usersServices.get(key))

      expectKernelError(error, 'SERVICE_NOT_FOUND')
    })

    it('rejects providing after the registering state has ended with INVALID_STATE', () => {
      const { stateHolder, registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      usersServices.provide(
        createServiceKey<IUsersService>('users.repository'),
        createUsersService()
      )
      stateHolder.transitionTo('starting')

      const error = captureError(() =>
        usersServices.provide(createServiceKey<IUsersService>('users.cache'), createUsersService())
      )

      expectKernelError(error, 'INVALID_STATE')
    })

    it.each(statesRejectingGet)('rejects getting in the %s state with INVALID_STATE', (state) => {
      const stateHolder = createKernelStateHolder()
      moveStateHolderTo(stateHolder, state)
      const registry = createServiceRegistry({ stateHolder })
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IUsersService>('users.repository')

      const error = captureError(() => usersServices.get(key))

      expectKernelError(error, 'INVALID_STATE')
    })
  })

  describe('kernel services', () => {
    it('gives a kernel service provided by the host to a module without dependencies', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IClock>('kernel.clock')
      const clock = createClock()

      registry.provideKernelService(key, clock)
      const obtained = usersServices.get(key)

      expect(obtained).toBe(clock)
    })

    it('gives a kernel service provided by the host to every module', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing', 'users'))
      const kernelToolsServices = registry.createModuleServices(createActingModule('kernel-tools'))
      const key = createServiceKey<IClock>('kernel.clock')
      const clock = createClock()

      registry.provideKernelService(key, clock)

      expect(usersServices.get(key)).toBe(clock)
      expect(billingServices.get(key)).toBe(clock)
      expect(kernelToolsServices.get(key)).toBe(clock)
    })

    it('gives a kernel service with a multi-segment name to a module', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IClock>('kernel.time.clock')
      const clock = createClock()

      registry.provideKernelService(key, clock)

      expect(usersServices.get(key)).toBe(clock)
    })

    it('rejects a module providing under a kernel key with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IClock>('kernel.clock')

      const error = captureError(() => usersServices.provide(key, createClock()))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('users')
    })

    it('rejects the host providing under a key of a module with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createRegisteringRegistry()
      const key = createServiceKey<IUsersService>('users.repository')

      const error = captureError(() => registry.provideKernelService(key, createUsersService()))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBeUndefined()
    })

    it('rejects the host providing a kernel service twice with DUPLICATE_SERVICE', () => {
      const { registry } = createRegisteringRegistry()
      const key = createServiceKey<IClock>('kernel.clock')
      registry.provideKernelService(key, createClock())

      const error = captureError(() => registry.provideKernelService(key, createClock()))

      expectKernelError(error, 'DUPLICATE_SERVICE')
      expect(error.moduleId).toBeUndefined()
    })

    it('lets the host provide a kernel service in the created state', () => {
      const stateHolder = createKernelStateHolder()
      const registry = createServiceRegistry({ stateHolder })
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IClock>('kernel.clock')
      const clock = createClock()

      registry.provideKernelService(key, clock)
      stateHolder.transitionTo('registering')

      expect(usersServices.get(key)).toBe(clock)
    })

    it.each<TKernelState>(['starting', 'running', 'stopping', 'stopped', 'failed'])(
      'rejects the host providing a kernel service in the %s state with INVALID_STATE',
      (state) => {
        const stateHolder = createKernelStateHolder()
        moveStateHolderTo(stateHolder, state)
        const registry = createServiceRegistry({ stateHolder })
        const key = createServiceKey<IClock>('kernel.clock')

        const error = captureError(() => registry.provideKernelService(key, createClock()))

        expectKernelError(error, 'INVALID_STATE')
        expect(error.moduleId).toBeUndefined()
      }
    )

    it('rejects getting a kernel service the host has not provided with SERVICE_NOT_FOUND', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IClock>('kernel.clock')

      const error = captureError(() => usersServices.get(key))

      expectKernelError(error, 'SERVICE_NOT_FOUND')
      expect(error.moduleId).toBe('users')
    })
  })

  describe('host reads', () => {
    it('gives the host a service a module provided, without a dependency on that module', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const key = createServiceKey<IUsersService>('users.repository')
      const service = createUsersService()
      usersServices.provide(key, service)

      const obtained = registry.getService(key)

      expect(obtained).toBe(service)
    })

    it('gives the host a kernel service it provided', () => {
      const { registry } = createRegisteringRegistry()
      const key = createServiceKey<IClock>('kernel.clock')
      const clock = createClock()
      registry.provideKernelService(key, clock)

      const obtained = registry.getService(key)

      expect(obtained).toBe(clock)
    })

    it('rejects the host getting a service that is not provided with SERVICE_NOT_FOUND carrying no module id', () => {
      const { registry } = createRegisteringRegistry()
      const key = createServiceKey<IUsersService>('users.repository')

      const error = captureError(() => registry.getService(key))

      expectKernelError(error, 'SERVICE_NOT_FOUND')
      expect(error.moduleId).toBeUndefined()
    })

    it.each(statesAllowingGet)('gives the host a provided service in the %s state', (state) => {
      const { stateHolder, registry } = createRegisteringRegistry()
      const key = createServiceKey<IUsersService>('users.repository')
      const service = createUsersService()
      registry.createModuleServices(createActingModule('users')).provide(key, service)

      moveStateHolderFromRegisteringTo(stateHolder, state)
      const obtained = registry.getService(key)

      expect(obtained).toBe(service)
    })

    it.each(statesRejectingGet)(
      'rejects the host getting a provided service in the %s state with INVALID_STATE',
      (state) => {
        const stateHolder = createKernelStateHolder()
        const registry = createServiceRegistry({ stateHolder })
        const key = createServiceKey<IClock>('kernel.clock')
        registry.provideKernelService(key, createClock())

        moveStateHolderTo(stateHolder, state)
        const error = captureError(() => registry.getService(key))

        expectKernelError(error, 'INVALID_STATE')
        expect(error.moduleId).toBeUndefined()
      }
    )
  })

  describe('isolation', () => {
    it('returns frozen module services', () => {
      const { registry } = createRegisteringRegistry()

      const usersServices = registry.createModuleServices(createActingModule('users'))

      expect(Object.isFrozen(usersServices)).toBe(true)
    })

    it('returns a frozen registry', () => {
      const stateHolder = createKernelStateHolder()

      const registry = createServiceRegistry({ stateHolder })

      expect(Object.isFrozen(registry)).toBe(true)
    })

    it('creates separate module services for each module', () => {
      const { registry } = createRegisteringRegistry()

      const usersServices = registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing'))

      expect(usersServices).not.toBe(billingServices)
    })

    it('provides on behalf of the module the services were created for', () => {
      const { registry } = createRegisteringRegistry()
      registry.createModuleServices(createActingModule('users'))
      const billingServices = registry.createModuleServices(createActingModule('billing'))
      const key = createServiceKey<IUsersService>('users.repository')

      const error = captureError(() => billingServices.provide(key, createUsersService()))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('billing')
    })

    it('gets on behalf of the module the services were created for', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      registry.createModuleServices(createActingModule('billing', 'users'))
      const shellServices = registry.createModuleServices(createActingModule('shell'))
      const key = createServiceKey<IUsersService>('users.repository')
      usersServices.provide(key, createUsersService())

      const error = captureError(() => shellServices.get(key))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('shell')
    })

    it('keeps the dependencies of module services from changes to the passed module', () => {
      const { registry } = createRegisteringRegistry()
      const usersServices = registry.createModuleServices(createActingModule('users'))
      const dependsOn: string[] = []
      const billingServices = registry.createModuleServices({ id: 'billing', dependsOn })
      const key = createServiceKey<IUsersService>('users.repository')
      usersServices.provide(key, createUsersService())

      dependsOn.push('users')
      const error = captureError(() => billingServices.get(key))

      expectKernelError(error, 'SERVICE_ACCESS_DENIED')
      expect(error.moduleId).toBe('billing')
    })

    it('keeps the module id of module services from changes to the passed module', () => {
      const { registry } = createRegisteringRegistry()
      const module = { id: 'billing', dependsOn: [] }
      const billingServices = registry.createModuleServices(module)
      const key = createServiceKey<IUsersService>('users.repository')

      module.id = 'users'
      const error = captureError(() => billingServices.provide(key, createUsersService()))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('billing')
    })
  })
})
