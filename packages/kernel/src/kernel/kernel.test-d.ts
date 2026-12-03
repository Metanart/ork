import { describe, expectTypeOf, it } from 'vitest'

import type { TKernelState } from '../kernel-state/kernel-state.js'
import type { IModuleContext } from '../module-context/module-context.js'
import type { IModuleDefinition } from '../module-definition/module-definition.js'
import { defineModule } from '../module-definition/module-definition.js'

import type { IKernel, IKernelOptions, TModuleSource } from './kernel.js'
import { createKernel } from './kernel.js'

interface IServerContext {
  readonly http: { readonly route: (path: string) => void }
}

describe('createKernel types', () => {
  it('takes the kernel options and returns a kernel', () => {
    expectTypeOf(createKernel).parameters.toEqualTypeOf<[IKernelOptions]>()
    expectTypeOf(createKernel).returns.toEqualTypeOf<IKernel>()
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
