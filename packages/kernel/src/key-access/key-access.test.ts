import { describe, expect, it } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { expectKernelError } from '../../test/fixtures/expect-kernel-error.js'
import type { TKernelErrorCode } from '../errors/errors.js'
import { isKernelError } from '../errors/errors.js'
import type { IKey, TKeyKind } from '../keys/keys.js'
import { createEventKey, createExtensionPointKey, createServiceKey } from '../keys/keys.js'

import type { IActingModule } from './key-access.js'
import {
  assertHostKeyOwnership,
  assertKeyAccess,
  assertKeyOwnership,
  freezeActingModule
} from './key-access.js'

interface IKeyKindCase {
  readonly kind: TKeyKind
  readonly create: (keyId: string) => IKey
  readonly accessDeniedCode: TKernelErrorCode
}

const keyKinds: readonly IKeyKindCase[] = [
  {
    kind: 'service',
    create: (keyId) => createServiceKey<unknown>(keyId),
    accessDeniedCode: 'SERVICE_ACCESS_DENIED'
  },
  {
    kind: 'extension-point',
    create: (keyId) => createExtensionPointKey<unknown>(keyId),
    accessDeniedCode: 'EXTENSION_POINT_ACCESS_DENIED'
  },
  {
    kind: 'event',
    create: (keyId) => createEventKey<unknown>(keyId),
    accessDeniedCode: 'EVENT_ACCESS_DENIED'
  }
]

function moduleOf(moduleId: string, ...dependsOn: string[]): IActingModule {
  return { id: moduleId, dependsOn }
}

function forgeKey(
  kind: TKeyKind,
  keyId: string,
  claimedOwnerId: string,
  isClaimedKernel: boolean
): IKey {
  return { kind, id: keyId, ownerId: claimedOwnerId, isKernel: isClaimedKernel }
}

describe('freezeActingModule', () => {
  it('copies the id and dependsOn of the passed module', () => {
    const module = moduleOf('billing', 'users', 'shell')

    const actingModule = freezeActingModule(module)

    expect(actingModule).toStrictEqual({ id: 'billing', dependsOn: ['users', 'shell'] })
  })

  it('copies only the id and dependsOn of a module with other fields', () => {
    const module = { id: 'billing', version: '1.0.0', dependsOn: ['users'] }

    const actingModule = freezeActingModule(module)

    expect(actingModule).toStrictEqual({ id: 'billing', dependsOn: ['users'] })
  })

  it('returns a frozen acting module', () => {
    const actingModule = freezeActingModule(moduleOf('billing', 'users'))

    expect(Object.isFrozen(actingModule)).toBe(true)
  })

  it('returns a frozen dependsOn', () => {
    const actingModule = freezeActingModule(moduleOf('billing', 'users'))

    expect(Object.isFrozen(actingModule.dependsOn)).toBe(true)
  })

  it('keeps the id from a later change of the passed module', () => {
    const module = { id: 'billing', dependsOn: [] }
    const actingModule = freezeActingModule(module)

    module.id = 'users'

    expect(actingModule.id).toBe('billing')
  })

  it('keeps dependsOn from a later change of the passed dependsOn', () => {
    const dependsOn: string[] = ['users']
    const actingModule = freezeActingModule({ id: 'billing', dependsOn })

    dependsOn.push('shell')

    expect(actingModule.dependsOn).toEqual(['users'])
  })

  it('leaves the passed module and its dependsOn mutable', () => {
    const dependsOn: string[] = ['users']
    const module = { id: 'billing', dependsOn }

    freezeActingModule(module)

    expect(Object.isFrozen(module)).toBe(false)
    expect(Object.isFrozen(dependsOn)).toBe(false)
  })
})

describe.each(keyKinds)('assertKeyOwnership with a $kind key', ({ kind, create }) => {
  it('accepts a key whose owner is the acting module', () => {
    const module = moduleOf('users')
    const key = create('users.repository')

    expect(() => assertKeyOwnership(module, key)).not.toThrow()
  })

  it('accepts a key with a multi-segment name whose owner is the acting module', () => {
    const module = moduleOf('billing')
    const key = create('billing.invoice.paid')

    expect(() => assertKeyOwnership(module, key)).not.toThrow()
  })

  it('rejects a key of another module with KEY_NAMESPACE_MISMATCH', () => {
    const module = moduleOf('billing')
    const key = create('users.repository')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
  })

  it('puts the acting module id on the KEY_NAMESPACE_MISMATCH error', () => {
    const module = moduleOf('billing')
    const key = create('users.repository')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(error).toHaveProperty('moduleId', 'billing')
  })

  it('rejects a key of a module from dependsOn with KEY_NAMESPACE_MISMATCH', () => {
    const module = moduleOf('billing', 'users')
    const key = create('users.repository')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'billing')
  })

  it('rejects a key whose owner only starts with the acting module id', () => {
    const module = moduleOf('users')
    const key = create('users-admin.repository')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'users')
  })

  it('rejects a key whose owner is a prefix of the acting module id', () => {
    const module = moduleOf('users-admin')
    const key = create('users.repository')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'users-admin')
  })

  it('rejects a kernel key with KEY_NAMESPACE_MISMATCH', () => {
    const module = moduleOf('users')
    const key = create('kernel.logger')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'users')
  })

  it('rejects a kernel key for a module whose id starts with kernel', () => {
    const module = moduleOf('kernel-tools')
    const key = create('kernel.logger')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'kernel-tools')
  })

  it('rejects a kernel key for a module whose id is kernel', () => {
    const module = moduleOf('kernel')
    const key = create('kernel.logger')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'kernel')
  })

  it('rejects a kernel key whose name repeats the acting module id', () => {
    const module = moduleOf('users')
    const key = create('kernel.users')

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'users')
  })

  it('rejects a key whose id belongs to another module even when it names the acting module as its owner', () => {
    const module = moduleOf('intruder')
    const key = forgeKey(kind, 'billing.api', 'intruder', false)

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'intruder')
  })

  it('rejects a key whose id is a kernel key id even when it names the acting module as its owner and is not marked as a kernel key', () => {
    const module = moduleOf('intruder')
    const key = forgeKey(kind, 'kernel.shutdown', 'intruder', false)

    const error = captureError(() => assertKeyOwnership(module, key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
    expect(error).toHaveProperty('moduleId', 'intruder')
  })

  it('accepts a key whose id belongs to the acting module whatever owner the key names', () => {
    const module = moduleOf('users')
    const key = forgeKey(kind, 'users.repository', 'billing', false)

    expect(() => assertKeyOwnership(module, key)).not.toThrow()
  })
})

describe.each(keyKinds)('assertHostKeyOwnership with a $kind key', ({ kind, create }) => {
  it('accepts a kernel key', () => {
    const key = create('kernel.logger')

    expect(() => assertHostKeyOwnership(key)).not.toThrow()
  })

  it('accepts a kernel key with a multi-segment name', () => {
    const key = create('kernel.lifecycle.started')

    expect(() => assertHostKeyOwnership(key)).not.toThrow()
  })

  it('accepts a kernel key whose name repeats a module id', () => {
    const key = create('kernel.users')

    expect(() => assertHostKeyOwnership(key)).not.toThrow()
  })

  it('rejects a key of a module with KEY_NAMESPACE_MISMATCH', () => {
    const key = create('users.repository')

    const error = captureError(() => assertHostKeyOwnership(key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
  })

  it('rejects a key of a module with a multi-segment name with KEY_NAMESPACE_MISMATCH', () => {
    const key = create('billing.invoice.paid')

    const error = captureError(() => assertHostKeyOwnership(key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
  })

  it('rejects a key whose owner only starts with kernel with KEY_NAMESPACE_MISMATCH', () => {
    const key = create('kernel-tools.logger')

    const error = captureError(() => assertHostKeyOwnership(key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
  })

  it('rejects a key of a module whose name starts with kernel with KEY_NAMESPACE_MISMATCH', () => {
    const key = create('users.kernel.logger')

    const error = captureError(() => assertHostKeyOwnership(key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
  })

  it('puts no module id on the KEY_NAMESPACE_MISMATCH error', () => {
    const key = create('users.repository')

    const error = captureError(() => assertHostKeyOwnership(key))

    expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
    expect(error.moduleId).toBeUndefined()
  })

  it('rejects a key whose id belongs to a module even when it is marked as a kernel key', () => {
    const key = forgeKey(kind, 'users.repository', 'kernel', true)

    const error = captureError(() => assertHostKeyOwnership(key))

    expect(isKernelError(error, 'KEY_NAMESPACE_MISMATCH')).toBe(true)
  })
})

describe.each(keyKinds)(
  'assertKeyAccess with a $kind key',
  ({ kind, create, accessDeniedCode }) => {
    it('allows a key of the acting module itself', () => {
      const module = moduleOf('users')
      const key = create('users.repository')

      expect(() => assertKeyAccess(module, key)).not.toThrow()
    })

    it('allows a kernel key to a module without dependencies', () => {
      const module = moduleOf('users')
      const key = create('kernel.logger')

      expect(() => assertKeyAccess(module, key)).not.toThrow()
    })

    it('allows a kernel key with a multi-segment name to a module with dependencies', () => {
      const module = moduleOf('billing', 'users')
      const key = create('kernel.lifecycle.started')

      expect(() => assertKeyAccess(module, key)).not.toThrow()
    })

    it('allows a key of a module in dependsOn', () => {
      const module = moduleOf('billing', 'users')
      const key = create('users.repository')

      expect(() => assertKeyAccess(module, key)).not.toThrow()
    })

    it('allows a key of every module in dependsOn', () => {
      const module = moduleOf('billing', 'users', 'shell', 'audit')

      expect(() => assertKeyAccess(module, create('users.repository'))).not.toThrow()
      expect(() => assertKeyAccess(module, create('shell.menu'))).not.toThrow()
      expect(() => assertKeyAccess(module, create('audit.entry.written'))).not.toThrow()
    })

    it(`denies a key of a transitive dependency with ${accessDeniedCode}`, () => {
      const module = moduleOf('app', 'billing')
      const key = create('users.repository')

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
    })

    it(`denies a key of an unrelated module with ${accessDeniedCode}`, () => {
      const module = moduleOf('billing')
      const key = create('users.repository')

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
    })

    it(`denies a key of an unrelated module to a module with other dependencies with ${accessDeniedCode}`, () => {
      const module = moduleOf('billing', 'shell', 'audit')
      const key = create('users.repository')

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
    })

    it(`denies a key of a module that depends on the acting module with ${accessDeniedCode}`, () => {
      const module = moduleOf('users')
      const key = create('billing.invoice')

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
    })

    it(`denies a key whose owner only starts with a dependency id with ${accessDeniedCode}`, () => {
      const module = moduleOf('billing', 'users')
      const key = create('users-admin.repository')

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
    })

    it('puts the acting module id on the access error of a transitive dependency', () => {
      const module = moduleOf('app', 'billing')
      const key = create('users.repository')

      const error = captureError(() => assertKeyAccess(module, key))

      expect(error).toHaveProperty('moduleId', 'app')
    })

    it('puts the acting module id on the access error of an unrelated module', () => {
      const module = moduleOf('billing')
      const key = create('users.repository')

      const error = captureError(() => assertKeyAccess(module, key))

      expect(error).toHaveProperty('moduleId', 'billing')
    })

    it(`denies a key whose id belongs to an unrelated module even when it is marked as a kernel key with ${accessDeniedCode}`, () => {
      const module = moduleOf('billing')
      const key = forgeKey(kind, 'users.repository', 'kernel', true)

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
      expect(error).toHaveProperty('moduleId', 'billing')
    })

    it(`denies a key whose id belongs to an unrelated module even when it names the acting module as its owner with ${accessDeniedCode}`, () => {
      const module = moduleOf('billing')
      const key = forgeKey(kind, 'users.repository', 'billing', false)

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
      expect(error).toHaveProperty('moduleId', 'billing')
    })

    it(`denies a key whose id belongs to an unrelated module even when it names a dependency as its owner with ${accessDeniedCode}`, () => {
      const module = moduleOf('billing', 'shell')
      const key = forgeKey(kind, 'users.repository', 'shell', false)

      const error = captureError(() => assertKeyAccess(module, key))

      expect(isKernelError(error, accessDeniedCode)).toBe(true)
      expect(error).toHaveProperty('moduleId', 'billing')
    })
  }
)
