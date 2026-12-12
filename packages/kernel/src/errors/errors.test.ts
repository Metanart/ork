import { beforeAll, describe, expect, it, vi } from 'vitest'

import type { TKernelErrorCode } from './errors.js'
import { isKernelError, KernelError } from './errors.js'

type TKernelPackage = typeof import('../index.js')

type TCodeWithoutDetails = Exclude<
  TKernelErrorCode,
  'DEPENDENCY_CYCLE' | 'MISSING_DEPENDENCY' | 'STOP_FAILED' | 'LIFECYCLE_FAILED'
>

const codesWithoutDetails: readonly TCodeWithoutDetails[] = [
  'INVALID_ID',
  'INVALID_MANIFEST',
  'INVALID_DEFINITION',
  'DUPLICATE_MODULE',
  'KEY_NAMESPACE_MISMATCH',
  'SERVICE_NOT_FOUND',
  'DUPLICATE_SERVICE',
  'SERVICE_ACCESS_DENIED',
  'EXTENSION_POINT_NOT_FOUND',
  'DUPLICATE_EXTENSION_POINT',
  'EXTENSION_POINT_ACCESS_DENIED',
  'EVENT_ACCESS_DENIED',
  'INVALID_STATE',
  'MODULE_SOURCE_FAILED',
  'DUPLICATE_CONTEXT_FIELD',
  'INVALID_CONTEXT_EXTENSION'
]

describe('KernelError', () => {
  it('carries the code, message, module id and original cause', () => {
    const cause = new Error('hook failed')

    const error = new KernelError('LIFECYCLE_FAILED', {
      message: 'register of users failed',
      moduleId: 'users',
      cause,
      details: { failures: [] }
    })

    expect(error.code).toBe('LIFECYCLE_FAILED')
    expect(error.message).toBe('register of users failed')
    expect(error.moduleId).toBe('users')
    expect(error.cause).toBe(cause)
  })

  it('has no module id when none is given', () => {
    const error = new KernelError('INVALID_STATE', { message: 'kernel already started' })

    expect(error.moduleId).toBeUndefined()
  })

  it('has no cause when none is given', () => {
    const error = new KernelError('INVALID_STATE', { message: 'kernel already started' })

    expect('cause' in error).toBe(false)
  })

  it('keeps a non-error value as the original cause', () => {
    const cause = { reason: 'rejected with a plain object' }

    const error = new KernelError('MODULE_SOURCE_FAILED', {
      message: 'module source failed',
      cause
    })

    expect(error.cause).toBe(cause)
  })

  it('is named KernelError', () => {
    const error = new KernelError('INVALID_ID', { message: 'invalid id' })

    expect(error.name).toBe('KernelError')
  })

  it('is an instance of both Error and KernelError', () => {
    const error = new KernelError('INVALID_ID', { message: 'invalid id' })

    expect(error).toBeInstanceOf(Error)
    expect(error).toBeInstanceOf(KernelError)
  })

  it.each(codesWithoutDetails)('creates an error with code %s', (code) => {
    const error = new KernelError(code, { message: `error ${code}`, moduleId: 'users' })

    expect(error).toBeInstanceOf(KernelError)
    expect(error.code).toBe(code)
    expect(error.moduleId).toBe('users')
    expect(error.details).toBeUndefined()
  })

  it('creates an error with code DEPENDENCY_CYCLE that exposes the cycle path', () => {
    const error = new KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      details: { cyclePath: ['a', 'b', 'c', 'a'] }
    })

    expect(error.code).toBe('DEPENDENCY_CYCLE')
    expect(error.details.cyclePath).toEqual(['a', 'b', 'c', 'a'])
  })

  it('creates an error with code MISSING_DEPENDENCY that exposes every missing dependency', () => {
    const error = new KernelError('MISSING_DEPENDENCY', {
      message: 'missing dependencies',
      details: {
        missingDependencies: [
          { moduleId: 'billing', dependencyId: 'users' },
          { moduleId: 'shell', dependencyId: 'menu' }
        ]
      }
    })

    expect(error.code).toBe('MISSING_DEPENDENCY')
    expect(error.details.missingDependencies).toEqual([
      { moduleId: 'billing', dependencyId: 'users' },
      { moduleId: 'shell', dependencyId: 'menu' }
    ])
  })

  it('creates an error with code STOP_FAILED that exposes the stop failures with their causes', () => {
    const billingCause = new Error('billing stop failed')
    const usersCause = new Error('users stop failed')

    const error = new KernelError('STOP_FAILED', {
      message: 'stop failed',
      details: {
        failures: [
          { moduleId: 'billing', cause: billingCause },
          { moduleId: 'users', cause: usersCause }
        ]
      }
    })

    expect(error.code).toBe('STOP_FAILED')
    expect(error.details.failures).toHaveLength(2)
    expect(error.details.failures[0]?.moduleId).toBe('billing')
    expect(error.details.failures[0]?.cause).toBe(billingCause)
    expect(error.details.failures[1]?.moduleId).toBe('users')
    expect(error.details.failures[1]?.cause).toBe(usersCause)
  })

  it('creates an error with code LIFECYCLE_FAILED that exposes the rollback failures with their causes', () => {
    const hookCause = new Error('start of app failed')
    const billingCause = new Error('billing stop failed')
    const usersCause = new Error('users stop failed')

    const error = new KernelError('LIFECYCLE_FAILED', {
      message: 'start of app failed',
      moduleId: 'app',
      cause: hookCause,
      details: {
        failures: [
          { moduleId: 'billing', cause: billingCause },
          { moduleId: 'users', cause: usersCause }
        ]
      }
    })

    expect(error.code).toBe('LIFECYCLE_FAILED')
    expect(error.moduleId).toBe('app')
    expect(error.cause).toBe(hookCause)
    expect(error.details.failures).toHaveLength(2)
    expect(error.details.failures[0]?.moduleId).toBe('billing')
    expect(error.details.failures[0]?.cause).toBe(billingCause)
    expect(error.details.failures[1]?.moduleId).toBe('users')
    expect(error.details.failures[1]?.cause).toBe(usersCause)
  })

  it('creates an error with code LIFECYCLE_FAILED that has no rollback failures', () => {
    const error = new KernelError('LIFECYCLE_FAILED', {
      message: 'register of users failed',
      moduleId: 'users',
      details: { failures: [] }
    })

    expect(error.details.failures).toEqual([])
  })

  it('freezes the cycle path', () => {
    const error = new KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      details: { cyclePath: ['a', 'b', 'a'] }
    })

    expect(Object.isFrozen(error.details)).toBe(true)
    expect(Object.isFrozen(error.details.cyclePath)).toBe(true)
  })

  it('freezes the list of missing dependencies', () => {
    const error = new KernelError('MISSING_DEPENDENCY', {
      message: 'missing dependencies',
      details: { missingDependencies: [{ moduleId: 'billing', dependencyId: 'users' }] }
    })

    expect(Object.isFrozen(error.details)).toBe(true)
    expect(Object.isFrozen(error.details.missingDependencies)).toBe(true)
    expect(Object.isFrozen(error.details.missingDependencies[0])).toBe(true)
  })

  it('freezes the list of stop failures', () => {
    const error = new KernelError('STOP_FAILED', {
      message: 'stop failed',
      details: { failures: [{ moduleId: 'billing', cause: new Error('boom') }] }
    })

    expect(Object.isFrozen(error.details)).toBe(true)
    expect(Object.isFrozen(error.details.failures)).toBe(true)
    expect(Object.isFrozen(error.details.failures[0])).toBe(true)
  })

  it('freezes the list of rollback failures', () => {
    const error = new KernelError('LIFECYCLE_FAILED', {
      message: 'start of app failed',
      moduleId: 'app',
      details: { failures: [{ moduleId: 'billing', cause: new Error('boom') }] }
    })

    expect(Object.isFrozen(error.details)).toBe(true)
    expect(Object.isFrozen(error.details.failures)).toBe(true)
    expect(Object.isFrozen(error.details.failures[0])).toBe(true)
  })

  it('is not affected by later changes to the rollback failures passed in', () => {
    const failures = [{ moduleId: 'billing', cause: new Error('boom') }]
    const error = new KernelError('LIFECYCLE_FAILED', {
      message: 'start of app failed',
      moduleId: 'app',
      details: { failures }
    })

    failures.push({ moduleId: 'users', cause: new Error('boom') })

    expect(error.details.failures).toHaveLength(1)
  })

  it('is not affected by later changes to the details passed in', () => {
    const cyclePath = ['a', 'b', 'a']
    const error = new KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      details: { cyclePath }
    })

    cyclePath.push('c')

    expect(error.details.cyclePath).toEqual(['a', 'b', 'a'])
  })

  it('exposes only the cycle path when the details have extra properties', () => {
    const details = { cyclePath: ['a', 'b', 'a'], extra: ['x'] }

    const error = new KernelError('DEPENDENCY_CYCLE', { message: 'dependency cycle', details })

    expect(error.details).toEqual({ cyclePath: ['a', 'b', 'a'] })
  })

  it('exposes only the missing dependencies when the details have extra properties', () => {
    const details = {
      missingDependencies: [{ moduleId: 'billing', dependencyId: 'users' }],
      extra: ['x']
    }

    const error = new KernelError('MISSING_DEPENDENCY', {
      message: 'missing dependencies',
      details
    })

    expect(error.details).toEqual({
      missingDependencies: [{ moduleId: 'billing', dependencyId: 'users' }]
    })
  })

  it('exposes only the stop failures when the details have extra properties', () => {
    const cause = new Error('billing stop failed')
    const details = { failures: [{ moduleId: 'billing', cause }], extra: ['x'] }

    const error = new KernelError('STOP_FAILED', { message: 'stop failed', details })

    expect(error.details).toEqual({ failures: [{ moduleId: 'billing', cause }] })
  })

  it('exposes only the rollback failures when the details have extra properties', () => {
    const cause = new Error('billing stop failed')
    const details = { failures: [{ moduleId: 'billing', cause }], extra: ['x'] }

    const error = new KernelError('LIFECYCLE_FAILED', {
      message: 'start of app failed',
      moduleId: 'app',
      details
    })

    expect(error.details).toEqual({ failures: [{ moduleId: 'billing', cause }] })
  })
})

describe('isKernelError', () => {
  it('returns true for a kernel error with the given code', () => {
    const error = new KernelError('SERVICE_NOT_FOUND', { message: 'service not found' })

    expect(isKernelError(error, 'SERVICE_NOT_FOUND')).toBe(true)
  })

  it('returns false for a kernel error with another code', () => {
    const error = new KernelError('SERVICE_NOT_FOUND', { message: 'service not found' })

    expect(isKernelError(error, 'DUPLICATE_SERVICE')).toBe(false)
  })

  it('returns false for an ordinary error', () => {
    const error = new Error('service not found')

    expect(isKernelError(error, 'SERVICE_NOT_FOUND')).toBe(false)
  })

  it('returns false for an ordinary error that has the same code property', () => {
    const error = Object.assign(new Error('service not found'), { code: 'SERVICE_NOT_FOUND' })

    expect(isKernelError(error, 'SERVICE_NOT_FOUND')).toBe(false)
  })

  it('returns false for a plain object that looks like a kernel error', () => {
    const value = { name: 'KernelError', code: 'SERVICE_NOT_FOUND', message: 'service not found' }

    expect(isKernelError(value, 'SERVICE_NOT_FOUND')).toBe(false)
  })

  it.each([undefined, null, 'SERVICE_NOT_FOUND', 42])(
    'returns false for the non-error value %s',
    (value) => {
      expect(isKernelError(value, 'SERVICE_NOT_FOUND')).toBe(false)
    }
  )

  it.each(codesWithoutDetails)(
    'returns true for a kernel error with code %s when no code is given',
    (code) => {
      const error = new KernelError(code, { message: `error ${code}` })

      expect(isKernelError(error)).toBe(true)
    }
  )

  it('returns true for a kernel error with details when no code is given', () => {
    const error = new KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      details: { cyclePath: ['users', 'billing', 'users'] }
    })

    expect(isKernelError(error)).toBe(true)
  })

  it('returns false for an ordinary error with a code property when no code is given', () => {
    const error = Object.assign(new Error('service not found'), { code: 'SERVICE_NOT_FOUND' })

    expect(isKernelError(error)).toBe(false)
  })

  it('returns false for a plain object that looks like a kernel error when no code is given', () => {
    const value = { name: 'KernelError', code: 'SERVICE_NOT_FOUND', message: 'service not found' }

    expect(isKernelError(value)).toBe(false)
  })

  it.each([undefined, null, 'SERVICE_NOT_FOUND', 42])(
    'returns false for the non-error value %s when no code is given',
    (value) => {
      expect(isKernelError(value)).toBe(false)
    }
  )
})

describe('isKernelError across copies of the package', () => {
  let secondCopy: TKernelPackage

  beforeAll(async () => {
    vi.resetModules()
    secondCopy = await import('../index.js')
  })

  it('loads the second copy as a separate module instance', () => {
    expect(secondCopy.KernelError).not.toBe(KernelError)
  })

  it('recognizes an error of another copy with the given code and reads its fields', () => {
    const error: unknown = new secondCopy.KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      moduleId: 'users',
      details: { cyclePath: ['users', 'billing', 'users'] }
    })

    const isRecognized = isKernelError(error, 'DEPENDENCY_CYCLE')

    expect(isRecognized).toBe(true)
    expect(isRecognized && error.moduleId).toBe('users')
    expect(isRecognized && error.details.cyclePath).toEqual(['users', 'billing', 'users'])
  })

  it('returns false for an error of another copy with another code', () => {
    const error = new secondCopy.KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      details: { cyclePath: ['users', 'billing', 'users'] }
    })

    expect(isKernelError(error, 'MISSING_DEPENDENCY')).toBe(false)
  })

  it('recognizes an error of the first copy in the second copy', () => {
    const error = new KernelError('SERVICE_NOT_FOUND', {
      message: 'service not found',
      moduleId: 'billing'
    })

    expect(secondCopy.isKernelError(error, 'SERVICE_NOT_FOUND')).toBe(true)
  })

  it('recognizes an error that carries the mark every version of the package shares', () => {
    const error = Object.assign(new Error('service not found'), { code: 'SERVICE_NOT_FOUND' })
    Object.defineProperty(error, Symbol.for('@metanart/kernel.KernelError'), { value: true })

    expect(isKernelError(error, 'SERVICE_NOT_FOUND')).toBe(true)
  })

  it('returns false for a plain object with the fields of a kernel error', () => {
    const value = {
      name: 'KernelError',
      message: 'dependency cycle',
      code: 'DEPENDENCY_CYCLE',
      moduleId: 'users',
      details: { cyclePath: ['users', 'billing', 'users'] }
    }

    expect(isKernelError(value, 'DEPENDENCY_CYCLE')).toBe(false)
    expect(secondCopy.isKernelError(value, 'DEPENDENCY_CYCLE')).toBe(false)
  })

  it('returns false for an ordinary error with the fields of a kernel error', () => {
    const error = Object.assign(new Error('dependency cycle'), {
      name: 'KernelError',
      code: 'DEPENDENCY_CYCLE',
      moduleId: 'users',
      details: { cyclePath: ['users', 'billing', 'users'] }
    })

    expect(isKernelError(error, 'DEPENDENCY_CYCLE')).toBe(false)
    expect(secondCopy.isKernelError(error, 'DEPENDENCY_CYCLE')).toBe(false)
  })

  it('recognizes an error of another copy when no code is given and reads its fields', () => {
    const error: unknown = new secondCopy.KernelError('SERVICE_NOT_FOUND', {
      message: 'service not found',
      moduleId: 'billing'
    })

    const isRecognized = isKernelError(error)

    expect(isRecognized).toBe(true)
    expect(isRecognized && error.code).toBe('SERVICE_NOT_FOUND')
    expect(isRecognized && error.moduleId).toBe('billing')
  })

  it('recognizes an error of the first copy in the second copy when no code is given', () => {
    const error = new KernelError('SERVICE_NOT_FOUND', { message: 'service not found' })

    expect(secondCopy.isKernelError(error)).toBe(true)
  })

  it('returns false for an ordinary error with the fields of a kernel error when no code is given', () => {
    const error = Object.assign(new Error('dependency cycle'), {
      name: 'KernelError',
      code: 'DEPENDENCY_CYCLE',
      moduleId: 'users'
    })

    expect(isKernelError(error)).toBe(false)
    expect(secondCopy.isKernelError(error)).toBe(false)
  })
})
