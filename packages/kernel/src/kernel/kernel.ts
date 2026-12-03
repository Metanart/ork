import type { IStopFailure } from '../errors/errors.js'
import { KernelError } from '../errors/errors.js'
import { createEventBus } from '../event-bus/event-bus.js'
import { createExtensionPointRegistry } from '../extension-point/extension-point.js'
import type { TKernelState } from '../kernel-state/kernel-state.js'
import { createKernelStateHolder } from '../kernel-state/kernel-state.js'
import { createConsoleLogger } from '../logger/logger.js'
import type { IModuleContext } from '../module-context/module-context.js'
import { createModuleContext } from '../module-context/module-context.js'
import type { IModuleDefinition } from '../module-definition/module-definition.js'
import { assertManifest } from '../module-definition/module-definition.js'
import { resolveModuleOrder } from '../resolution/resolution.js'
import { createServiceRegistry } from '../service-registry/service-registry.js'

export type TModuleSource =
  | readonly IModuleDefinition<IModuleContext>[]
  | (() => Promise<readonly IModuleDefinition<IModuleContext>[]>)

export interface IKernelOptions {
  readonly modules: TModuleSource
}

export interface IKernel {
  readonly getState: () => TKernelState
  readonly start: () => Promise<void>
  readonly stop: () => Promise<void>
}

type TContextsByDefinition = ReadonlyMap<IModuleDefinition<IModuleContext>, IModuleContext>

type TStartHookName = 'register' | 'start'

export function createKernel(options: IKernelOptions): IKernel {
  const moduleSource =
    typeof options.modules === 'function' ? options.modules : [...options.modules]
  let modules: readonly IModuleDefinition<IModuleContext>[] = []
  const logger = createConsoleLogger()
  const stateHolder = createKernelStateHolder()
  const serviceRegistry = createServiceRegistry({ stateHolder })
  const extensionPointRegistry = createExtensionPointRegistry({ stateHolder })
  const eventBus = createEventBus({ stateHolder, logger })
  let contextsByDefinition: TContextsByDefinition = new Map()

  function createContextsByDefinition(): TContextsByDefinition {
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
          logger
        })
      ])
    )
  }

  function createLifecycleError(
    hookName: TStartHookName,
    definition: IModuleDefinition<IModuleContext>,
    cause: unknown,
    failures: readonly IStopFailure[]
  ): KernelError<'LIFECYCLE_FAILED'> {
    const moduleId = definition.id
    return new KernelError('LIFECYCLE_FAILED', {
      message: `The ${hookName} hook of module "${moduleId}" failed`,
      moduleId,
      cause,
      details: { failures }
    })
  }

  async function stopModules(
    startedContextsByDefinition: TContextsByDefinition
  ): Promise<IStopFailure[]> {
    const failures: IStopFailure[] = []
    for (const [definition, context] of [...startedContextsByDefinition].reverse()) {
      try {
        await definition.stop?.(context)
      } catch (cause) {
        failures.push({ moduleId: definition.id, cause })
      }
      eventBus.unsubscribeModuleHandlers(definition.id)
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

  async function registerModules(): Promise<void> {
    for (const [definition, context] of contextsByDefinition) {
      try {
        await definition.register(context)
      } catch (cause) {
        throw createLifecycleError('register', definition, cause, [])
      }
    }
  }

  async function startModules(): Promise<void> {
    const startedContextsByDefinition = new Map<IModuleDefinition<IModuleContext>, IModuleContext>()
    for (const [definition, context] of contextsByDefinition) {
      try {
        await definition.start?.(context)
      } catch (cause) {
        unsubscribeUnstartedModuleHandlers(startedContextsByDefinition)
        const failures = await stopModules(startedContextsByDefinition)
        throw createLifecycleError('start', definition, cause, failures)
      }
      startedContextsByDefinition.set(definition, context)
    }
  }

  async function loadModules(): Promise<readonly IModuleDefinition<IModuleContext>[]> {
    if (typeof moduleSource !== 'function') {
      return moduleSource
    }
    try {
      return [...(await moduleSource())]
    } catch (cause) {
      throw new KernelError('MODULE_SOURCE_FAILED', {
        message: 'The module source failed to return the module list',
        cause
      })
    }
  }

  async function runStart(): Promise<void> {
    modules = await loadModules()
    contextsByDefinition = createContextsByDefinition()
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

  return Object.freeze({ getState: stateHolder.getState, start, stop })
}
