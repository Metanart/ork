import { assertType, describe, expectTypeOf, it } from 'vitest'

import type { IModuleContext } from '../module-context/module-context.js'
import type { IModuleManifest } from '../module-manifest/module-manifest.js'

import type { IModuleDefinition } from './module-definition.js'
import { defineModule } from './module-definition.js'

interface IServerContext {
  readonly moduleId: string
  readonly http: { readonly route: (path: string) => void }
}

interface IWebContext {
  readonly moduleId: string
  readonly router: { readonly navigate: (path: string) => void }
}

declare function acceptWebModule(definition: IModuleDefinition<IWebContext>): void

describe('defineModule types', () => {
  it('returns a module definition for the given context type', () => {
    const definition = defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: () => {}
    })

    expectTypeOf(definition).toEqualTypeOf<IModuleDefinition<IServerContext>>()
  })

  it('passes the environment context type to the register hook', () => {
    defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        expectTypeOf(context).toEqualTypeOf<IServerContext>()
      }
    })
  })

  it('passes the environment context type to the start hook', () => {
    defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: () => {},
      start: (context) => {
        expectTypeOf(context).toEqualTypeOf<IServerContext>()
      }
    })
  })

  it('passes the environment context type to the stop hook', () => {
    defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: () => {},
      stop: (context) => {
        expectTypeOf(context).toEqualTypeOf<IServerContext>()
      }
    })
  })

  it('passes the base module context to every hook when no context type is given', () => {
    defineModule({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        expectTypeOf(context).toEqualTypeOf<IModuleContext>()
      },
      start: (context) => {
        expectTypeOf(context).toEqualTypeOf<IModuleContext>()
      },
      stop: (context) => {
        expectTypeOf(context).toEqualTypeOf<IModuleContext>()
      }
    })
  })

  it('returns a module definition of the base module context when no context type is given', () => {
    const definition = defineModule({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: () => {}
    })

    expectTypeOf(definition).toEqualTypeOf<IModuleDefinition<IModuleContext>>()
  })

  it('does not give hooks access to context fields outside the environment context type', () => {
    defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        // @ts-expect-error
        context.router.navigate('/billing')
      }
    })
  })

  it('does not accept a hook that requires a context type other than the environment one', () => {
    defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      // @ts-expect-error
      register: (context: IWebContext) => {
        context.router.navigate('/billing')
      }
    })
  })

  it('does not accept a module of one environment where a module of another is expected', () => {
    const definition = defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        context.http.route('/billing')
      }
    })

    // @ts-expect-error
    acceptWebModule(definition)
  })

  it('lets an environment set its own context type through the definition type', () => {
    const definition: IModuleDefinition<IWebContext> = {
      id: 'shell',
      version: '1.0.0',
      dependsOn: [],
      register: (context) => {
        expectTypeOf(context).toEqualTypeOf<IWebContext>()
      }
    }

    acceptWebModule(defineModule(definition))
  })

  it('requires the register hook', () => {
    // @ts-expect-error
    defineModule<IServerContext>({ id: 'billing', version: '1.0.0', dependsOn: [] })
  })

  it('makes the start and stop hooks optional', () => {
    assertType<IModuleDefinition<IServerContext>>(
      defineModule<IServerContext>({
        id: 'billing',
        version: '1.0.0',
        dependsOn: [],
        register: () => {}
      })
    )
  })

  it('accepts asynchronous hooks', () => {
    assertType<IModuleDefinition<IServerContext>>(
      defineModule<IServerContext>({
        id: 'billing',
        version: '1.0.0',
        dependsOn: [],
        register: async () => {},
        start: async () => {},
        stop: async () => {}
      })
    )
  })

  it('requires the module id', () => {
    // @ts-expect-error
    defineModule<IServerContext>({ version: '1.0.0', dependsOn: [], register: () => {} })
  })

  it('requires the version', () => {
    // @ts-expect-error
    defineModule<IServerContext>({ id: 'billing', dependsOn: [], register: () => {} })
  })

  it('requires the dependency list', () => {
    // @ts-expect-error
    defineModule<IServerContext>({ id: 'billing', version: '1.0.0', register: () => {} })
  })
})

describe('IModuleDefinition types', () => {
  it('is a module manifest', () => {
    expectTypeOf<IModuleDefinition<IServerContext>>().toExtend<IModuleManifest>()
  })

  it('passes the base module context to the hooks when no context type is given', () => {
    expectTypeOf<IModuleDefinition['register']>().parameter(0).toEqualTypeOf<IModuleContext>()
  })

  it('passes the base module context to the hooks of a definition a function returns as a module definition', () => {
    function createBillingModule(): IModuleDefinition {
      return defineModule({
        id: 'billing',
        version: '1.0.0',
        dependsOn: [],
        register: (context) => {
          expectTypeOf(context).toEqualTypeOf<IModuleContext>()
        }
      })
    }

    assertType<IModuleDefinition>(createBillingModule())
  })

  it('types the manifest fields', () => {
    expectTypeOf<IModuleManifest>().toEqualTypeOf<{
      readonly id: string
      readonly version: string
      readonly dependsOn: readonly string[]
    }>()
  })

  it('does not allow the module id to be reassigned', () => {
    const definition = defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: () => {}
    })

    // @ts-expect-error
    definition.id = 'users'
  })

  it('does not allow the dependency list to be changed', () => {
    const definition = defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: () => {}
    })

    // @ts-expect-error
    definition.dependsOn.push('users')
  })

  it('does not allow a hook to be replaced', () => {
    const definition = defineModule<IServerContext>({
      id: 'billing',
      version: '1.0.0',
      dependsOn: [],
      register: () => {}
    })

    // @ts-expect-error
    definition.register = () => {}
  })
})
