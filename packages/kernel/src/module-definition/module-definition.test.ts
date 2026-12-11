import { describe, expect, it } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { expectKernelError } from '../../test/fixtures/expect-kernel-error.js'

import type { IModuleDefinition } from './module-definition.js'
import { defineModule } from './module-definition.js'

function noop(): void {}

function definitionOf(overrides: Partial<IModuleDefinition> = {}): IModuleDefinition {
  return { id: 'billing', version: '1.0.0', dependsOn: ['users'], register: noop, ...overrides }
}

function definitionWith(field: keyof IModuleDefinition, value: unknown): IModuleDefinition {
  const definition = definitionOf({ id: 'billing' })
  Reflect.set(definition, field, value)
  return definition
}

function definitionWithout(field: keyof IModuleDefinition): IModuleDefinition {
  const definition = definitionOf({ id: 'billing' })
  Reflect.deleteProperty(definition, field)
  return definition
}

function defineUntypedModule(definition: unknown): unknown {
  return Reflect.apply(defineModule, undefined, [definition])
}

describe('defineModule', () => {
  describe('valid manifest', () => {
    it('keeps the module id', () => {
      const definition = defineModule(definitionOf({ id: 'billing' }))

      expect(definition.id).toBe('billing')
    })

    it('keeps the module version', () => {
      const definition = defineModule(definitionOf({ version: '2.3.4' }))

      expect(definition.version).toBe('2.3.4')
    })

    it('keeps the dependencies in the given order', () => {
      const definition = defineModule(definitionOf({ dependsOn: ['users', 'currency', 'audit'] }))

      expect(definition.dependsOn).toEqual(['users', 'currency', 'audit'])
    })

    it('accepts a module without dependencies', () => {
      const definition = defineModule(definitionOf({ dependsOn: [] }))

      expect(definition.dependsOn).toEqual([])
    })

    it('accepts a hyphenated module id and hyphenated dependency ids', () => {
      const definition = defineModule(
        definitionOf({ id: 'user-profile', dependsOn: ['user-settings', 'kernel-tools'] })
      )

      expect(definition.id).toBe('user-profile')
      expect(definition.dependsOn).toEqual(['user-settings', 'kernel-tools'])
    })
  })

  describe('hooks', () => {
    it('keeps the register hook', () => {
      const register = (): void => {}

      const definition = defineModule(definitionOf({ register }))

      expect(definition.register).toBe(register)
    })

    it('accepts a module without start and stop hooks', () => {
      const definition = defineModule({
        id: 'users',
        version: '1.0.0',
        dependsOn: [],
        register: noop
      })

      expect(definition.start).toBeUndefined()
      expect(definition.stop).toBeUndefined()
    })

    it('keeps the start hook', () => {
      const start = (): void => {}

      const definition = defineModule(definitionOf({ start }))

      expect(definition.start).toBe(start)
    })

    it('keeps the stop hook', () => {
      const stop = (): void => {}

      const definition = defineModule(definitionOf({ stop }))

      expect(definition.stop).toBe(stop)
    })

    it('keeps asynchronous hooks', () => {
      const register = async (): Promise<void> => {}
      const start = async (): Promise<void> => {}
      const stop = async (): Promise<void> => {}

      const definition = defineModule(definitionOf({ register, start, stop }))

      expect(definition.register).toBe(register)
      expect(definition.start).toBe(start)
      expect(definition.stop).toBe(stop)
    })

    it('accepts start and stop hooks that hold undefined', () => {
      const definition = definitionWith('start', undefined)
      Reflect.set(definition, 'stop', undefined)

      const defined = defineModule(definition)

      expect(defined.start).toBeUndefined()
      expect(defined.stop).toBeUndefined()
    })
  })

  describe('invalid definition', () => {
    it.each([[null], [undefined], ['billing'], [42], [[]], [noop]])(
      'rejects the definition %s that is not an object with INVALID_DEFINITION and no module id',
      (definition) => {
        const error = captureError(() => defineUntypedModule(definition))

        expectKernelError(error, 'INVALID_DEFINITION')
        expect(error.moduleId).toBeUndefined()
      }
    )

    it('rejects a definition without a register hook with INVALID_DEFINITION carrying the module id', () => {
      const error = captureError(() => defineModule(definitionWithout('register')))

      expectKernelError(error, 'INVALID_DEFINITION')
      expect(error.moduleId).toBe('billing')
    })

    it.each(['register', 42, null, {}])(
      'rejects the register hook %s that is not a function with INVALID_DEFINITION carrying the module id',
      (register) => {
        const error = captureError(() => defineModule(definitionWith('register', register)))

        expectKernelError(error, 'INVALID_DEFINITION')
        expect(error.moduleId).toBe('billing')
      }
    )

    it.each([true, 'start', null])(
      'rejects the start hook %s that is not a function with INVALID_DEFINITION carrying the module id',
      (start) => {
        const error = captureError(() => defineModule(definitionWith('start', start)))

        expectKernelError(error, 'INVALID_DEFINITION')
        expect(error.moduleId).toBe('billing')
      }
    )

    it.each([42, 'stop', null])(
      'rejects the stop hook %s that is not a function with INVALID_DEFINITION carrying the module id',
      (stop) => {
        const error = captureError(() => defineModule(definitionWith('stop', stop)))

        expectKernelError(error, 'INVALID_DEFINITION')
        expect(error.moduleId).toBe('billing')
      }
    )
  })

  describe('invalid module id', () => {
    it.each(['', 'Billing', '1billing', 'billing-', 'bill--ing', 'bill ing', 'billing.core'])(
      "rejects the module id '%s' with INVALID_ID",
      (moduleId) => {
        const error = captureError(() => defineModule(definitionOf({ id: moduleId })))

        expectKernelError(error, 'INVALID_ID')
      }
    )

    it('rejects a definition without a module id with INVALID_ID and no module id', () => {
      const error = captureError(() => defineModule(definitionWithout('id')))

      expectKernelError(error, 'INVALID_ID')
      expect(error.moduleId).toBeUndefined()
    })

    it.each([[42], [null], [['billing']]])(
      'rejects the module id %s that is not a string with INVALID_ID and no module id',
      (moduleId) => {
        const error = captureError(() => defineModule(definitionWith('id', moduleId)))

        expectKernelError(error, 'INVALID_ID')
        expect(error.moduleId).toBeUndefined()
      }
    )

    it('rejects the reserved module id kernel with INVALID_ID', () => {
      const error = captureError(() => defineModule(definitionOf({ id: 'kernel' })))

      expectKernelError(error, 'INVALID_ID')
    })

    it('rejects an invalid module id without a module id on the error', () => {
      const error = captureError(() => defineModule(definitionOf({ id: 'Billing' })))

      expectKernelError(error, 'INVALID_ID')
      expect(error.moduleId).toBeUndefined()
    })

    it('rejects the reserved module id without a module id on the error', () => {
      const error = captureError(() => defineModule(definitionOf({ id: 'kernel' })))

      expectKernelError(error, 'INVALID_ID')
      expect(error.moduleId).toBeUndefined()
    })

    it('reports no module id when both the module id and a dependency id are invalid', () => {
      const error = captureError(() =>
        defineModule(definitionOf({ id: 'Billing', dependsOn: ['Users'] }))
      )

      expectKernelError(error, 'INVALID_ID')
      expect(error.moduleId).toBeUndefined()
    })
  })

  describe('invalid dependency id', () => {
    it.each(['', 'Users', '1users', 'users-', 'us--ers', 'us ers', 'users.core'])(
      "rejects the dependency id '%s' with INVALID_ID",
      (dependencyId) => {
        const error = captureError(() =>
          defineModule(definitionOf({ dependsOn: ['currency', dependencyId] }))
        )

        expectKernelError(error, 'INVALID_ID')
      }
    )

    it.each([[42], [null], [['users']]])(
      'rejects the dependency id %s that is not a string with INVALID_ID carrying the module id',
      (dependencyId) => {
        const error = captureError(() =>
          defineModule(definitionWith('dependsOn', ['currency', dependencyId]))
        )

        expectKernelError(error, 'INVALID_ID')
        expect(error.moduleId).toBe('billing')
      }
    )

    it('rejects a dependency on the reserved id kernel with INVALID_ID', () => {
      const error = captureError(() => defineModule(definitionOf({ dependsOn: ['kernel'] })))

      expectKernelError(error, 'INVALID_ID')
    })

    it('carries the id of the module whose dependency id is invalid', () => {
      const error = captureError(() =>
        defineModule(definitionOf({ id: 'billing', dependsOn: ['Users'] }))
      )

      expectKernelError(error, 'INVALID_ID')
      expect(error.moduleId).toBe('billing')
    })

    it('carries the id of the module that depends on the reserved id', () => {
      const error = captureError(() =>
        defineModule(definitionOf({ id: 'billing', dependsOn: ['kernel'] }))
      )

      expectKernelError(error, 'INVALID_ID')
      expect(error.moduleId).toBe('billing')
    })
  })

  describe('invalid manifest', () => {
    it('rejects a module that depends on itself with INVALID_MANIFEST', () => {
      const error = captureError(() =>
        defineModule(definitionOf({ id: 'billing', dependsOn: ['users', 'billing'] }))
      )

      expectKernelError(error, 'INVALID_MANIFEST')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects a duplicate in dependsOn with INVALID_MANIFEST', () => {
      const error = captureError(() =>
        defineModule(definitionOf({ id: 'billing', dependsOn: ['users', 'currency', 'users'] }))
      )

      expectKernelError(error, 'INVALID_MANIFEST')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects an empty version with INVALID_MANIFEST', () => {
      const error = captureError(() => defineModule(definitionOf({ id: 'billing', version: '' })))

      expectKernelError(error, 'INVALID_MANIFEST')
      expect(error.moduleId).toBe('billing')
    })

    it('rejects a definition without a version with INVALID_MANIFEST carrying the module id', () => {
      const error = captureError(() => defineModule(definitionWithout('version')))

      expectKernelError(error, 'INVALID_MANIFEST')
      expect(error.moduleId).toBe('billing')
    })

    it.each([[2], [null], [['1.0.0']]])(
      'rejects the version %s that is not a string with INVALID_MANIFEST carrying the module id',
      (version) => {
        const error = captureError(() => defineModule(definitionWith('version', version)))

        expectKernelError(error, 'INVALID_MANIFEST')
        expect(error.moduleId).toBe('billing')
      }
    )

    it('rejects a definition without dependsOn with INVALID_MANIFEST carrying the module id', () => {
      const error = captureError(() => defineModule(definitionWithout('dependsOn')))

      expectKernelError(error, 'INVALID_MANIFEST')
      expect(error.moduleId).toBe('billing')
    })

    it.each(['users', null, { 0: 'users', length: 1 }])(
      'rejects dependsOn %s that is not a list with INVALID_MANIFEST carrying the module id',
      (dependsOn) => {
        const error = captureError(() => defineModule(definitionWith('dependsOn', dependsOn)))

        expectKernelError(error, 'INVALID_MANIFEST')
        expect(error.moduleId).toBe('billing')
      }
    )
  })

  describe('immutability', () => {
    it('returns a frozen definition', () => {
      const definition = defineModule(definitionOf())

      expect(Object.isFrozen(definition)).toBe(true)
    })

    it('returns frozen dependencies', () => {
      const definition = defineModule(definitionOf())

      expect(Object.isFrozen(definition.dependsOn)).toBe(true)
    })

    it('does not let the module id be changed', () => {
      const definition = defineModule(definitionOf({ id: 'billing' }))

      const changed = Reflect.set(definition, 'id', 'users')

      expect(changed).toBe(false)
      expect(definition.id).toBe('billing')
    })

    it('does not let the version be changed', () => {
      const definition = defineModule(definitionOf({ version: '1.0.0' }))

      const changed = Reflect.set(definition, 'version', '')

      expect(changed).toBe(false)
      expect(definition.version).toBe('1.0.0')
    })

    it('does not let the register hook be replaced', () => {
      const register = (): void => {}
      const definition = defineModule(definitionOf({ register }))

      const changed = Reflect.set(definition, 'register', noop)

      expect(changed).toBe(false)
      expect(definition.register).toBe(register)
    })

    it('does not let a stop hook be added', () => {
      const definition = defineModule(definitionOf())

      const changed = Reflect.set(definition, 'stop', noop)

      expect(changed).toBe(false)
      expect(definition.stop).toBeUndefined()
    })

    it('does not let a dependency be added', () => {
      const definition = defineModule(definitionOf({ dependsOn: ['users'] }))

      const changed = Reflect.set(definition.dependsOn, 1, 'kernel')

      expect(changed).toBe(false)
      expect(definition.dependsOn).toEqual(['users'])
    })

    it('is not affected by later changes to the given dependency list', () => {
      const dependsOn = ['users']
      const definition = defineModule(definitionOf({ dependsOn }))

      Reflect.set(dependsOn, 0, 'billing')

      expect(definition.dependsOn).toEqual(['users'])
    })

    it('is not affected by later changes to the given manifest', () => {
      const input = { id: 'billing', version: '1.0.0', dependsOn: ['users'], register: noop }
      const definition = defineModule(input)

      Reflect.set(input, 'version', '')

      expect(definition.version).toBe('1.0.0')
    })
  })
})
