import { KernelError } from "../errors/errors.js";
import type { IKernelStateHolder } from "../kernel-state/kernel-state.js";
import { assertKeyAccess, assertKeyOwnership } from "../key-access/key-access.js";
import type { IActingModule } from "../key-access/key-access.js";
import type { IServiceKey } from "../keys/keys.js";

export interface IServiceRegistryOptions {
  readonly stateHolder: IKernelStateHolder;
}

export interface IModuleServices {
  readonly provide: <GService>(key: IServiceKey<GService>, service: NoInfer<GService>) => void;
  readonly get: <GService>(key: IServiceKey<GService>) => GService;
}

export interface IServiceRegistry {
  readonly provideKernelService: <GService>(
    key: IServiceKey<GService>,
    service: NoInfer<GService>,
  ) => void;
  readonly createModuleServices: (module: IActingModule) => IModuleServices;
}

export function createServiceRegistry(options: IServiceRegistryOptions): IServiceRegistry {
  const { stateHolder } = options;
  const servicesByKeyId = new Map<string, unknown>();

  function storeService<GService>(
    key: IServiceKey<GService>,
    service: GService,
    moduleId: string | undefined,
  ): void {
    if (servicesByKeyId.has(key.id)) {
      throw new KernelError("DUPLICATE_SERVICE", {
        message: `The service "${key.id}" is already provided`,
        ...(moduleId === undefined ? {} : { moduleId }),
      });
    }
    servicesByKeyId.set(key.id, service);
  }

  function createModuleServices(module: IActingModule): IModuleServices {
    const actingModule: IActingModule = Object.freeze({
      id: module.id,
      dependsOn: Object.freeze([...module.dependsOn]),
    });

    return Object.freeze({
      provide: <GService>(key: IServiceKey<GService>, service: GService): void => {
        stateHolder.assertActionAllowed("provide-service");
        assertKeyOwnership(actingModule, key);
        storeService(key, service, actingModule.id);
      },
      get: <GService>(key: IServiceKey<GService>): GService => {
        stateHolder.assertActionAllowed("get-service");
        assertKeyAccess(actingModule, key);
        if (!servicesByKeyId.has(key.id)) {
          throw new KernelError("SERVICE_NOT_FOUND", {
            message: `The service "${key.id}" is not provided`,
            moduleId: actingModule.id,
          });
        }
        return servicesByKeyId.get(key.id) as GService;
      },
    });
  }

  return Object.freeze({
    provideKernelService: <GService>(key: IServiceKey<GService>, service: GService): void => {
      if (!key.isKernel) {
        throw new KernelError("KEY_NAMESPACE_MISMATCH", {
          message: `The host cannot provide the service "${key.id}" of a module`,
        });
      }
      storeService(key, service, undefined);
    },
    createModuleServices,
  });
}
