import { describe, expectTypeOf, it } from 'vitest'

import type { IModuleContribution } from '../extension-point/extension-point.js'
import type { TKernelState } from '../kernel-state/kernel-state.js'
import { createEventKey, createExtensionPointKey, createServiceKey } from '../keys/keys.js'
import type { ILogger } from '../logger/logger.js'
import type { IModuleContext, TContextExtension } from '../module-context/module-context.js'
import type { IModuleDefinition } from '../module-definition/module-definition.js'
import { defineModule } from '../module-definition/module-definition.js'
import type { IModuleManifest } from '../module-manifest/module-manifest.js'

import type { IEnvironmentKernelOptions, IKernel, IKernelOptions, TModuleSource } from './kernel.js'
import { createKernel } from './kernel.js'

interface IHttpServer {
  readonly route: (path: string) => void
}

interface IServerContext {
  readonly http: IHttpServer
}

interface IWebContext {
  readonly navigate: (path: string) => void
}

interface IClock {
  readonly now: () => number
}

interface ISettingsPage {
  readonly title: string
}

interface IShutdownRequested {
  readonly reason: string
}

declare const kernelOptions: IKernelOptions
declare const environmentKernelOptions: IEnvironmentKernelOptions<IServerContext>
declare const http: IHttpServer
declare const logger: ILogger
declare const serverContextExtension: TContextExtension<IServerContext>
declare const kernel: IKernel

const clockKey = createServiceKey<IClock>('kernel.clock')
const settingsPageKey = createExtensionPointKey<ISettingsPage>('kernel.settings-page')
const shutdownRequestedKey = createEventKey<IShutdownRequested>('kernel.shutdown-requested')

function defineServerModule(): IModuleDefinition<IModuleContext & IServerContext> {
  return defineModule<IModuleContext & IServerContext>({
    id: 'billing',
    version: '1.0.0',
    dependsOn: [],
    register: (context) => {
      context.http.route('/billing')
    }
  })
}

function defineBaseModule(): IModuleDefinition<IModuleContext> {
  return defineModule<IModuleContext>({
    id: 'users',
    version: '1.0.0',
    dependsOn: [],
    register: (context) => {
      context.logger.info('registered')
    }
  })
}

function defineWebModule(): IModuleDefinition<IModuleContext & IWebContext> {
  return defineModule<IModuleContext & IWebContext>({
    id: 'shell',
    version: '1.0.0',
    dependsOn: [],
    register: (context) => {
      context.navigate('/shell')
    }
  })
}

describe('createKernel types', () => {
  it('takes the kernel options and returns a kernel', () => {
    expectTypeOf(createKernel).toBeCallableWith(kernelOptions)
    expectTypeOf(createKernel).returns.toEqualTypeOf<IKernel>()
  })

  it('takes the kernel options of an environment and returns a kernel', () => {
    expectTypeOf(createKernel(environmentKernelOptions)).toEqualTypeOf<IKernel>()
  })

  it('reads the kernel state', () => {
    expectTypeOf<IKernel['getState']>().returns.toEqualTypeOf<TKernelState>()
  })

  it('starts and stops the kernel asynchronously', () => {
    expectTypeOf<IKernel['start']>().returns.toEqualTypeOf<Promise<void>>()
    expectTypeOf<IKernel['stop']>().returns.toEqualTypeOf<Promise<void>>()
  })

  it('takes its modules from a module source', () => {
    expectTypeOf<IKernelOptions['modules']>().toEqualTypeOf<TModuleSource>()
  })

  it('accepts a static list or an asynchronous function that returns the list as a module source', () => {
    expectTypeOf<TModuleSource>().toEqualTypeOf<
      | readonly IModuleDefinition<IModuleContext>[]
      | (() => Promise<readonly IModuleDefinition<IModuleContext>[]>)
    >()
  })

  it('passes the base module context to the hooks of the modules of a static list', () => {
    expectTypeOf<Extract<TModuleSource, readonly unknown[]>[number]['register']>()
      .parameter(0)
      .toEqualTypeOf<IModuleContext>()
  })

  it('passes the base module context to the hooks of the modules an asynchronous module source returns', () => {
    expectTypeOf<Awaited<ReturnType<Extract<TModuleSource, () => unknown>>>[number]['register']>()
      .parameter(0)
      .toEqualTypeOf<IModuleContext>()
  })

  it('accepts an asynchronous module source that returns modules whose hooks use the base module context', () => {
    const definition = defineModule<IModuleContext>({
      id: 'users',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        context.logger.info('registered')
      }
    })

    createKernel({ modules: async () => [definition] })
  })

  it('does not accept an asynchronous module source that returns modules whose hooks need fields of an environment', () => {
    const definition = defineModule<IModuleContext & IServerContext>({
      id: 'users',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        context.http.route('/users')
      }
    })

    // @ts-expect-error
    createKernel({ modules: async () => [definition] })
  })

  it('does not accept a module source that returns something other than module definitions', () => {
    // @ts-expect-error
    createKernel({ modules: async () => ['users'] })
  })

  it('accepts a module whose hooks use the base module context', () => {
    const definition = defineModule<IModuleContext>({
      id: 'users',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        context.logger.info('registered')
      }
    })

    createKernel({ modules: [definition] })
  })

  it('passes the base module context to the hooks of a module defined in the module list', () => {
    createKernel({
      modules: [
        defineModule({
          id: 'users',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context).toEqualTypeOf<IModuleContext>()
          }
        })
      ]
    })
  })

  it('accepts a module whose hooks do not use the module context', () => {
    const definition = defineModule({
      id: 'users',
      version: '1.0.0',
      dependsOn: [],
      register: () => {}
    })

    createKernel({ modules: [definition] })
  })

  it('does not accept a module whose hooks need fields of an environment', () => {
    const definition = defineModule<IModuleContext & IServerContext>({
      id: 'users',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        context.http.route('/users')
      }
    })

    // @ts-expect-error
    createKernel({ modules: [definition] })
  })

  it('does not allow the kernel to be changed', () => {
    const kernel = createKernel({ modules: [] })

    // @ts-expect-error
    kernel.start = async () => {}
  })
})

describe('createKernel types with a context extension', () => {
  it('accepts modules whose hooks take the base module context together with the fields the context extension returns', () => {
    createKernel({ modules: [defineServerModule()], contextExtension: serverContextExtension })
  })

  it('accepts modules whose hooks take the fields an inline context extension returns', () => {
    createKernel({ modules: [defineServerModule()], contextExtension: () => ({ http }) })
  })

  it('accepts an inline context extension that reads the module manifest', () => {
    createKernel({
      modules: [defineBaseModule(), defineServerModule()],
      contextExtension: (manifest) => ({
        http: {
          route: (path: string) => {
            expectTypeOf(manifest).toEqualTypeOf<IModuleManifest>()
            void path
          }
        }
      })
    })
  })

  it('accepts modules whose hooks take only the base module context', () => {
    createKernel({ modules: [defineBaseModule()], contextExtension: serverContextExtension })
  })

  it('accepts a module defined with no context type whose hooks use the base module context', () => {
    const definition = defineModule({
      id: 'users',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        context.logger.info('registered')
      }
    })

    createKernel({
      modules: [definition, defineServerModule()],
      contextExtension: serverContextExtension
    })
  })

  it('accepts modules of the base module context and of the environment in one list', () => {
    createKernel({
      modules: [defineBaseModule(), defineServerModule()],
      contextExtension: serverContextExtension
    })
  })

  it('accepts an asynchronous module source that returns modules whose hooks take the fields the context extension returns', () => {
    createKernel({
      modules: async () => [defineServerModule()],
      contextExtension: serverContextExtension
    })
  })

  it('does not accept modules whose hooks need a field the context extension does not return', () => {
    createKernel({
      // @ts-expect-error
      modules: [defineWebModule()],
      contextExtension: serverContextExtension
    })
  })

  it('does not accept an asynchronous module source that returns modules whose hooks need a field the context extension does not return', () => {
    createKernel({
      // @ts-expect-error
      modules: async () => [defineWebModule()],
      contextExtension: serverContextExtension
    })
  })

  it('does not accept modules whose hooks need fields of an environment when the context extension returns no field', () => {
    createKernel({
      // @ts-expect-error
      modules: [defineServerModule()],
      contextExtension: () => ({})
    })
  })

  it('takes a context extension that returns the fields of the environment', () => {
    expectTypeOf<IEnvironmentKernelOptions<IServerContext>['contextExtension']>().toEqualTypeOf<
      TContextExtension<IServerContext>
    >()
  })

  it('does not accept a context extension that returns something other than an object', () => {
    createKernel({
      modules: [defineBaseModule()],
      // @ts-expect-error
      contextExtension: () => 'http'
    })
  })
})

describe('createKernel types of a module written in the module list of an environment kernel', () => {
  const defineEnvironmentModule = defineModule<IModuleContext & IServerContext>

  it('gives a module written as an object the fields the context extension returns', () => {
    createKernel({
      modules: [
        {
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context).toEqualTypeOf<IModuleContext & IServerContext>()
          }
        }
      ],
      contextExtension: serverContextExtension
    })
  })

  it('gives a module written as an object the fields an inline context extension returns', () => {
    createKernel({
      modules: [
        {
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register(context) {
            expectTypeOf(context.http).toEqualTypeOf<IHttpServer>()
          }
        }
      ],
      contextExtension: () => ({ http })
    })
  })

  it('gives a module written as an object in the list of an asynchronous module source the fields the context extension returns', () => {
    createKernel({
      modules: async () => [
        {
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context).toEqualTypeOf<IModuleContext & IServerContext>()
          }
        }
      ],
      contextExtension: serverContextExtension
    })
  })

  it('gives a module written as an object the fields of a context extension that reads the manifest and is written before the module list', () => {
    createKernel({
      contextExtension: (manifest) => ({ http, title: manifest.id }),
      modules: [
        {
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context.http).toEqualTypeOf<IHttpServer>()
            expectTypeOf(context.title).toEqualTypeOf<string>()
          }
        }
      ]
    })
  })

  it('gives a module written as an object no field of a context extension that reads the manifest and is written after the module list', () => {
    createKernel({
      modules: [
        {
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context).not.toHaveProperty('http')
          }
        }
      ],
      contextExtension: (manifest) => ({ http, title: manifest.id })
    })
  })

  it('gives a module that defineModule defines in the module list only the base module context', () => {
    createKernel({
      contextExtension: serverContextExtension,
      modules: [
        defineModule({
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context).toEqualTypeOf<IModuleContext>()
          }
        })
      ]
    })
  })

  it('gives a module that defineModule defines in the module list the fields of the environment when the kernel is given the environment type', () => {
    createKernel<IServerContext>({
      modules: [
        defineModule({
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context).toEqualTypeOf<IModuleContext & IServerContext>()
          }
        })
      ],
      contextExtension: serverContextExtension
    })
  })

  it('gives a module that a function of the environment defines in the module list the fields of the environment', () => {
    createKernel({
      modules: [
        defineEnvironmentModule({
          id: 'billing',
          version: '1.0.0',
          dependsOn: [],
          register: (context) => {
            expectTypeOf(context).toEqualTypeOf<IModuleContext & IServerContext>()
          }
        })
      ],
      contextExtension: (manifest) => ({ http, title: manifest.id })
    })
  })
})

describe('createKernel types without a context extension', () => {
  it('accepts modules whose hooks take the base module context when the host gives a logger', () => {
    createKernel({ modules: [defineBaseModule()], logger })
  })

  it('does not accept modules whose hooks need fields of an environment when the host gives a logger', () => {
    // @ts-expect-error
    createKernel({ modules: [defineServerModule()], logger })
  })
})

describe('createKernel types of the logger', () => {
  it('takes the logger the host gives', () => {
    expectTypeOf<IKernelOptions['logger']>().toEqualTypeOf<ILogger | undefined>()
    expectTypeOf<IEnvironmentKernelOptions<IServerContext>['logger']>().toEqualTypeOf<
      ILogger | undefined
    >()
  })

  it('does not accept a logger without one of the levels', () => {
    createKernel({
      modules: [defineBaseModule()],
      // @ts-expect-error
      logger: { debug: () => {}, info: () => {}, warn: () => {} }
    })
  })
})

describe('IKernel host API types', () => {
  it('gives the host every ability as a method of the kernel next to start, stop and the kernel state, with no setter of the logger or the context extension', () => {
    expectTypeOf<keyof IKernel>().toEqualTypeOf<
      | 'getState'
      | 'start'
      | 'stop'
      | 'provideKernelService'
      | 'declareKernelExtensionPoint'
      | 'getService'
      | 'readContributions'
      | 'publishKernelEvent'
    >()
  })

  it('infers the type of a service the host gets from the key', () => {
    expectTypeOf(kernel.getService(clockKey)).toEqualTypeOf<IClock>()
  })

  it('takes a kernel service of the type of the key', () => {
    kernel.provideKernelService(clockKey, { now: () => 0 })
  })

  it('does not accept a kernel service of the wrong type', () => {
    // @ts-expect-error
    kernel.provideKernelService(clockKey, { now: () => 'now' })
  })

  it('does not accept a key of another kind for a kernel service', () => {
    // @ts-expect-error
    kernel.provideKernelService(settingsPageKey, { title: 'Settings' })
  })

  it('declares a kernel extension point with an extension point key only', () => {
    kernel.declareKernelExtensionPoint(settingsPageKey)
    // @ts-expect-error
    kernel.declareKernelExtensionPoint(clockKey)
  })

  it('infers the type of the contributions the host reads from the key', () => {
    expectTypeOf(kernel.readContributions(settingsPageKey)).toEqualTypeOf<
      readonly IModuleContribution<ISettingsPage>[]
    >()
  })

  it('does not allow the contributions the host reads to be changed', () => {
    const contributions = kernel.readContributions(settingsPageKey)

    // @ts-expect-error
    contributions.push({ moduleId: 'users', contribution: { title: 'Users' } })
  })

  it('publishes a kernel event with a payload of the type of the key and completes asynchronously', () => {
    expectTypeOf(
      kernel.publishKernelEvent(shutdownRequestedKey, { reason: 'update' })
    ).toEqualTypeOf<Promise<void>>()
  })

  it('does not accept a kernel event payload of the wrong type', () => {
    // @ts-expect-error
    void kernel.publishKernelEvent(shutdownRequestedKey, { reason: 1 })
  })

  it('does not accept a key of another kind for a kernel event', () => {
    // @ts-expect-error
    void kernel.publishKernelEvent(clockKey, { now: () => 0 })
  })

  it('does not allow the host API to be changed', () => {
    // @ts-expect-error
    kernel.getService = () => {
      throw new Error('replaced')
    }
  })
})

describe('IModuleContext isolation types', () => {
  it('does not give a module the host API in its module context', () => {
    expectTypeOf<IModuleContext>().not.toHaveProperty('provideKernelService')
    expectTypeOf<IModuleContext>().not.toHaveProperty('declareKernelExtensionPoint')
    expectTypeOf<IModuleContext>().not.toHaveProperty('getService')
    expectTypeOf<IModuleContext>().not.toHaveProperty('readContributions')
    expectTypeOf<IModuleContext>().not.toHaveProperty('publishKernelEvent')
    expectTypeOf<IModuleContext>().not.toHaveProperty('start')
    expectTypeOf<IModuleContext>().not.toHaveProperty('stop')
  })
})
