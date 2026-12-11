import type { IStopFailure } from '../errors/errors.js'
import { KernelError } from '../errors/errors.js'
import { createEventBus } from '../event-bus/event-bus.js'
import type { IModuleContribution } from '../extension-point/extension-point.js'
import { createExtensionPointRegistry } from '../extension-point/extension-point.js'
import type { TKernelState } from '../kernel-state/kernel-state.js'
import { createKernelStateHolder } from '../kernel-state/kernel-state.js'
import type { IEventKey, IExtensionPointKey, IServiceKey } from '../keys/keys.js'
import type { ILogger } from '../logger/logger.js'
import { createConsoleLogger } from '../logger/logger.js'
import type { IModuleContext, TContextExtension } from '../module-context/module-context.js'
import { createModuleContext } from '../module-context/module-context.js'
import type { IModuleDefinition, IModuleManifest } from '../module-definition/module-definition.js'
import { assertManifest } from '../module-definition/module-definition.js'
import { resolveModuleOrder } from '../resolution/resolution.js'
import { createServiceRegistry } from '../service-registry/service-registry.js'

export type TModuleSource<GContext = IModuleContext> =
  readonly IModuleDefinition<GContext>[] | (() => Promise<readonly IModuleDefinition<GContext>[]>)

export interface IKernelOptions {
  readonly modules: TModuleSource
  readonly logger?: ILogger
}

export interface IEnvironmentKernelOptions<GEnvironmentContext extends object> {
  readonly modules: TModuleSource<IModuleContext & GEnvironmentContext>
  readonly logger?: ILogger
  readonly contextExtension: TContextExtension<GEnvironmentContext>
}

export interface IKernel {
  readonly getState: () => TKernelState
  readonly start: () => Promise<void>
  readonly stop: () => Promise<void>
  readonly provideKernelService: <GService>(
    key: IServiceKey<GService>,
    service: NoInfer<GService>
  ) => void
  readonly declareKernelExtensionPoint: <GContribution>(
    key: IExtensionPointKey<GContribution>
  ) => void
  readonly getService: <GService>(key: IServiceKey<GService>) => GService
  readonly readContributions: <GContribution>(
    key: IExtensionPointKey<GContribution>
  ) => readonly IModuleContribution<GContribution>[]
  readonly publishKernelEvent: <GPayload>(
    key: IEventKey<GPayload>,
    payload: NoInfer<GPayload>
  ) => Promise<void>
}

type TContextsByDefinition = ReadonlyMap<IModuleDefinition<IModuleContext>, IModuleContext>

type TStartHookName = 'register' | 'start'

export function createKernel<GEnvironmentContext extends object>(
  options: IEnvironmentKernelOptions<GEnvironmentContext>
): IKernel
export function createKernel(options: IKernelOptions): IKernel
export function createKernel(options: IKernelOptions | IEnvironmentKernelOptions<object>): IKernel {
  const moduleSource =
    typeof options.modules === 'function' ? options.modules : [...options.modules]
  const contextExtension = 'contextExtension' in options ? options.contextExtension : undefined
  const logger = options.logger ?? createConsoleLogger()
  const stateHolder = createKernelStateHolder()
  const serviceRegistry = createServiceRegistry({ stateHolder })
  const extensionPointRegistry = createExtensionPointRegistry({ stateHolder })
  const eventBus = createEventBus({ stateHolder, logger })
  let contextsByDefinition: TContextsByDefinition = new Map()

  function createContextsByDefinition(
    modules: readonly IModuleDefinition<IModuleContext>[]
  ): TContextsByDefinition {
    for (const definition of modules) {
      assertManifest(definition)
    }
    return new Map(
      resolveModuleOrder(modules).map((definition) => [
        definition,
        createModuleContext({
          manifest: definition,
          serviceRegistry,
          extensionPointRegistry,
          eventBus,
          logger,
          contextExtension: (manifest) => extendContext(definition, manifest)
        })
      ])
    )
  }

  function extendContext(
    definition: IModuleDefinition<IModuleContext>,
    manifest: IModuleManifest
  ): object {
    if (contextExtension === undefined) {
      return {}
    }
    try {
      return contextExtension(manifest)
    } catch (cause) {
      throw createLifecycleError(
        `The context extension failed for module "${definition.id}"`,
        definition,
        cause,
        []
      )
    }
  }

  function createHookError(
    hookName: TStartHookName,
    definition: IModuleDefinition<IModuleContext>,
    cause: unknown,
    failures: readonly IStopFailure[]
  ): KernelError<'LIFECYCLE_FAILED'> {
    return createLifecycleError(
      `The ${hookName} hook of module "${definition.id}" failed`,
      definition,
      cause,
      failures
    )
  }

  function createLifecycleError(
    message: string,
    definition: IModuleDefinition<IModuleContext>,
    cause: unknown,
    failures: readonly IStopFailure[]
  ): KernelError<'LIFECYCLE_FAILED'> {
    return new KernelError('LIFECYCLE_FAILED', {
      message,
      moduleId: definition.id,
      cause,
      details: { failures }
    })
  }

  async function stopModules(
    contextsToStopByDefinition: TContextsByDefinition
  ): Promise<IStopFailure[]> {
    const failures: IStopFailure[] = []
    for (const [definition, context] of [...contextsToStopByDefinition].reverse()) {
      eventBus.unsubscribeModuleHandlers(definition.id)
      await eventBus.waitForModuleHandlers(definition.id)
      try {
        await definition.stop?.(context)
      } catch (cause) {
        failures.push({ moduleId: definition.id, cause })
      }
    }
    return failures
  }

  function unsubscribeUnstartedModuleHandlers(
    startedContextsByDefinition: TContextsByDefinition
  ): void {
    for (const definition of contextsByDefinition.keys()) {
      if (!startedContextsByDefinition.has(definition)) {
        eventBus.unsubscribeModuleHandlers(definition.id)
      }
    }
  }

  async function rollBackModules(
    registeredContextsByDefinition: TContextsByDefinition,
    startedContextsByDefinition: TContextsByDefinition
  ): Promise<IStopFailure[]> {
    stateHolder.transitionTo('stopping')
    unsubscribeUnstartedModuleHandlers(startedContextsByDefinition)
    return stopModules(registeredContextsByDefinition)
  }

  async function registerModules(): Promise<void> {
    const registeredContextsByDefinition = new Map<
      IModuleDefinition<IModuleContext>,
      IModuleContext
    >()
    const noStartedContextsByDefinition: TContextsByDefinition = new Map()
    for (const [definition, context] of contextsByDefinition) {
      registeredContextsByDefinition.set(definition, context)
      try {
        await definition.register(context)
      } catch (cause) {
        const failures = await rollBackModules(
          registeredContextsByDefinition,
          noStartedContextsByDefinition
        )
        throw createHookError('register', definition, cause, failures)
      }
    }
  }

  async function startModules(): Promise<void> {
    const startedContextsByDefinition = new Map<IModuleDefinition<IModuleContext>, IModuleContext>()
    for (const [definition, context] of contextsByDefinition) {
      try {
        await definition.start?.(context)
      } catch (cause) {
        const failures = await rollBackModules(contextsByDefinition, startedContextsByDefinition)
        throw createHookError('start', definition, cause, failures)
      }
      startedContextsByDefinition.set(definition, context)
    }
  }

  async function getModules(): Promise<readonly IModuleDefinition<IModuleContext>[]> {
    if (typeof moduleSource !== 'function') {
      return moduleSource
    }
    try {
      return await moduleSource()
    } catch (cause) {
      throw new KernelError('MODULE_SOURCE_FAILED', {
        message: 'The module source failed to return the module list',
        cause
      })
    }
  }

  async function runStart(): Promise<void> {
    const modules = await getModules()
    contextsByDefinition = createContextsByDefinition(modules)
    await registerModules()
    stateHolder.transitionTo('starting')
    await startModules()
    stateHolder.transitionTo('running')
  }

  async function start(): Promise<void> {
    stateHolder.transitionTo('registering')
    try {
      await runStart()
    } catch (error) {
      stateHolder.transitionTo('failed')
      throw error
    }
  }

  async function stop(): Promise<void> {
    stateHolder.transitionTo('stopping')
    const failures = await stopModules(contextsByDefinition)
    stateHolder.transitionTo('stopped')
    if (failures.length > 0) {
      throw new KernelError('STOP_FAILED', {
        message: `Stopping failed for modules: ${failures.map(({ moduleId }) => moduleId).join(', ')}`,
        details: { failures }
      })
    }
  }

  return Object.freeze({
    getState: stateHolder.getState,
    start,
    stop,
    provideKernelService: serviceRegistry.provideKernelService,
    declareKernelExtensionPoint: extensionPointRegistry.declareKernelExtensionPoint,
    getService: serviceRegistry.getService,
    readContributions: extensionPointRegistry.readContributions,
    publishKernelEvent: eventBus.publishKernelEvent
  })
}
