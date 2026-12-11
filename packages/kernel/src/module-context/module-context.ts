import { KernelError } from '../errors/errors.js'
import type { IEventBus, IModuleEventBus } from '../event-bus/event-bus.js'
import type {
  IExtensionPointRegistry,
  IModuleExtensionPoints
} from '../extension-point/extension-point.js'
import type { IActingModule } from '../key-access/key-access.js'
import type { ILogger } from '../logger/logger.js'
import type { IModuleManifest } from '../module-definition/module-definition.js'
import { createModuleLogger } from '../module-logger/module-logger.js'
import type { IModuleServices, IServiceRegistry } from '../service-registry/service-registry.js'

export interface IModuleContext {
  readonly moduleId: string
  readonly manifest: IModuleManifest
  readonly services: IModuleServices
  readonly extensionPoints: IModuleExtensionPoints
  readonly eventBus: IModuleEventBus
  readonly logger: ILogger
}

export type TContextExtension<GEnvironmentContext extends object> = (
  manifest: IModuleManifest
) => GEnvironmentContext

export interface IBaseModuleContextOptions {
  readonly manifest: IModuleManifest
  readonly serviceRegistry: IServiceRegistry
  readonly extensionPointRegistry: IExtensionPointRegistry
  readonly eventBus: IEventBus
  readonly logger: ILogger
}

export interface IModuleContextOptions<
  GEnvironmentContext extends object
> extends IBaseModuleContextOptions {
  readonly contextExtension: TContextExtension<GEnvironmentContext>
}

function freezeManifest(manifest: IModuleManifest): IModuleManifest {
  return Object.freeze({
    id: manifest.id,
    version: manifest.version,
    dependsOn: Object.freeze([...manifest.dependsOn])
  })
}

function isEnumerableDataField(fields: object, field: string | symbol): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(fields, field)
  return descriptor?.enumerable === true && 'value' in descriptor
}

function assertPlainFields(moduleId: string, fields: object): void {
  const prototype: unknown = Object.getPrototypeOf(fields)
  if (prototype !== Object.prototype && prototype !== null) {
    throw new KernelError('INVALID_CONTEXT_EXTENSION', {
      message: `The context extension of module "${moduleId}" returns an object that is not a plain object`,
      moduleId
    })
  }
  for (const field of Reflect.ownKeys(fields)) {
    if (!isEnumerableDataField(fields, field)) {
      throw new KernelError('INVALID_CONTEXT_EXTENSION', {
        message: `The context extension of module "${moduleId}" returns the field "${String(field)}" that is not an enumerable data field`,
        moduleId
      })
    }
  }
}

function assertNoBaseFields(moduleId: string, baseContext: IModuleContext, fields: object): void {
  for (const field of Reflect.ownKeys(fields)) {
    if (Object.hasOwn(baseContext, field)) {
      throw new KernelError('DUPLICATE_CONTEXT_FIELD', {
        message: `The context extension of module "${moduleId}" returns the base field "${String(field)}"`,
        moduleId
      })
    }
  }
}

export function createModuleContext(
  options: IBaseModuleContextOptions & { readonly contextExtension?: undefined }
): IModuleContext
export function createModuleContext<GEnvironmentContext extends object>(
  options: IModuleContextOptions<GEnvironmentContext>
): IModuleContext & GEnvironmentContext
export function createModuleContext(
  options: IBaseModuleContextOptions & {
    readonly contextExtension?: TContextExtension<object> | undefined
  }
): IModuleContext {
  const { serviceRegistry, extensionPointRegistry, eventBus, logger, contextExtension } = options
  const manifest = freezeManifest(options.manifest)
  const actingModule: IActingModule = { id: manifest.id, dependsOn: manifest.dependsOn }
  const baseContext: IModuleContext = {
    moduleId: manifest.id,
    manifest,
    services: serviceRegistry.createModuleServices(actingModule),
    extensionPoints: extensionPointRegistry.createModuleExtensionPoints(actingModule),
    eventBus: eventBus.createModuleEventBus(actingModule),
    logger: createModuleLogger(logger, manifest.id)
  }
  const environmentContext = contextExtension?.(manifest) ?? {}
  assertPlainFields(manifest.id, environmentContext)
  assertNoBaseFields(manifest.id, baseContext, environmentContext)
  return Object.freeze({ ...environmentContext, ...baseContext })
}
