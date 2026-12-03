import { KernelError } from '../errors/errors.js'
import type { IKernelStateHolder } from '../kernel-state/kernel-state.js'
import type { IActingModule } from '../key-access/key-access.js'
import {
  assertHostKeyOwnership,
  assertKeyAccess,
  assertKeyOwnership,
  freezeActingModule
} from '../key-access/key-access.js'
import type { IServiceKey } from '../keys/keys.js'

export interface IServiceRegistryOptions {
  readonly stateHolder: IKernelStateHolder
}

export interface IModuleServices {
  readonly provide: <GService>(key: IServiceKey<GService>, service: NoInfer<GService>) => void
  readonly get: <GService>(key: IServiceKey<GService>) => GService
}

export interface IServiceRegistry {
  readonly provideKernelService: <GService>(
    key: IServiceKey<GService>,
    service: NoInfer<GService>
  ) => void
  readonly getService: <GService>(key: IServiceKey<GService>) => GService
  readonly createModuleServices: (module: IActingModule) => IModuleServices
}

export function createServiceRegistry(options: IServiceRegistryOptions): IServiceRegistry {
  const { stateHolder } = options
  const servicesByKeyId = new Map<string, unknown>()

  function storeService<GService>(
    key: IServiceKey<GService>,
    service: GService,
    moduleId: string | undefined
  ): void {
    if (servicesByKeyId.has(key.id)) {
      throw new KernelError('DUPLICATE_SERVICE', {
        message: `The service "${key.id}" is already provided`,
        ...(moduleId === undefined ? {} : { moduleId })
      })
    }
    servicesByKeyId.set(key.id, service)
  }

  function getStoredService<GService>(
    key: IServiceKey<GService>,
    moduleId: string | undefined
  ): GService {
    if (!servicesByKeyId.has(key.id)) {
      throw new KernelError('SERVICE_NOT_FOUND', {
        message: `The service "${key.id}" is not provided`,
        ...(moduleId === undefined ? {} : { moduleId })
      })
    }
    return servicesByKeyId.get(key.id) as GService
  }

  function createModuleServices(module: IActingModule): IModuleServices {
    const actingModule = freezeActingModule(module)

    return Object.freeze({
      provide: <GService>(key: IServiceKey<GService>, service: GService): void => {
        stateHolder.assertActionAllowed('provide-service')
        assertKeyOwnership(actingModule, key)
        storeService(key, service, actingModule.id)
      },
      get: <GService>(key: IServiceKey<GService>): GService => {
        stateHolder.assertActionAllowed('get-service')
        assertKeyAccess(actingModule, key)
        return getStoredService(key, actingModule.id)
      }
    })
  }

  return Object.freeze({
    provideKernelService: <GService>(key: IServiceKey<GService>, service: GService): void => {
      stateHolder.assertActionAllowed('provide-kernel-service')
      assertHostKeyOwnership(key)
      storeService(key, service, undefined)
    },
    getService: <GService>(key: IServiceKey<GService>): GService => {
      stateHolder.assertActionAllowed('get-service')
      return getStoredService(key, undefined)
    },
    createModuleServices
  })
}
