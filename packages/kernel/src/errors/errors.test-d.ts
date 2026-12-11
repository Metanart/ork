import { assertType, describe, expectTypeOf, it } from 'vitest'

import type { IMissingDependency, IStopFailure, TKernelErrorCode } from './errors.js'
import { isKernelError, KernelError } from './errors.js'

describe('TKernelErrorCode', () => {
  it('is the closed set of codes from the kernel error table', () => {
    expectTypeOf<TKernelErrorCode>().toEqualTypeOf<
      | 'INVALID_ID'
      | 'INVALID_MANIFEST'
      | 'INVALID_DEFINITION'
      | 'DUPLICATE_MODULE'
      | 'MISSING_DEPENDENCY'
      | 'DEPENDENCY_CYCLE'
      | 'KEY_NAMESPACE_MISMATCH'
      | 'SERVICE_NOT_FOUND'
      | 'DUPLICATE_SERVICE'
      | 'SERVICE_ACCESS_DENIED'
      | 'EXTENSION_POINT_NOT_FOUND'
      | 'DUPLICATE_EXTENSION_POINT'
      | 'EXTENSION_POINT_ACCESS_DENIED'
      | 'EVENT_ACCESS_DENIED'
      | 'INVALID_STATE'
      | 'LIFECYCLE_FAILED'
      | 'STOP_FAILED'
      | 'MODULE_SOURCE_FAILED'
      | 'DUPLICATE_CONTEXT_FIELD'
      | 'INVALID_CONTEXT_EXTENSION'
    >()
  })

  it('does not accept an unknown code', () => {
    // @ts-expect-error
    assertType<TKernelErrorCode>('UNKNOWN_CODE')
  })
})

describe('KernelError types', () => {
  it('does not compile with an unknown code', () => {
    // @ts-expect-error
    new KernelError('UNKNOWN_CODE', { message: 'unknown' })
  })

  it('infers the code type from the constructor argument', () => {
    const error = new KernelError('INVALID_ID', { message: 'invalid id' })

    expectTypeOf(error.code).toEqualTypeOf<'INVALID_ID'>()
  })

  it('types the module id as an optional string', () => {
    const error = new KernelError('INVALID_ID', { message: 'invalid id' })

    expectTypeOf(error.moduleId).toEqualTypeOf<string | undefined>()
  })

  it('requires a message', () => {
    // @ts-expect-error
    new KernelError('INVALID_ID', { moduleId: 'users' })
  })

  it('types the cycle path of a DEPENDENCY_CYCLE error', () => {
    const error = new KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      details: { cyclePath: ['a', 'b', 'a'] }
    })

    expectTypeOf(error.details.cyclePath).toEqualTypeOf<readonly string[]>()
  })

  it('types the missing dependencies of a MISSING_DEPENDENCY error', () => {
    const error = new KernelError('MISSING_DEPENDENCY', {
      message: 'missing dependencies',
      details: { missingDependencies: [{ moduleId: 'billing', dependencyId: 'users' }] }
    })

    expectTypeOf(error.details.missingDependencies).toEqualTypeOf<readonly IMissingDependency[]>()
    expectTypeOf<IMissingDependency>().toEqualTypeOf<{
      readonly moduleId: string
      readonly dependencyId: string
    }>()
  })

  it('types the failures of a STOP_FAILED error', () => {
    const error = new KernelError('STOP_FAILED', {
      message: 'stop failed',
      details: { failures: [{ moduleId: 'billing', cause: new Error('boom') }] }
    })

    expectTypeOf(error.details.failures).toEqualTypeOf<readonly IStopFailure[]>()
    expectTypeOf<IStopFailure>().toEqualTypeOf<{
      readonly moduleId: string
      readonly cause: unknown
    }>()
  })

  it('types the rollback failures of a LIFECYCLE_FAILED error', () => {
    const error = new KernelError('LIFECYCLE_FAILED', {
      message: 'start of app failed',
      moduleId: 'app',
      details: { failures: [{ moduleId: 'billing', cause: new Error('boom') }] }
    })

    expectTypeOf(error.details.failures).toEqualTypeOf<readonly IStopFailure[]>()
  })

  it('requires the rollback failures for a LIFECYCLE_FAILED error', () => {
    // @ts-expect-error
    new KernelError('LIFECYCLE_FAILED', { message: 'start of app failed', moduleId: 'app' })
  })

  it('has no details for a code without extra data', () => {
    const error = new KernelError('INVALID_STATE', { message: 'invalid state' })

    expectTypeOf(error.details).toEqualTypeOf<undefined>()
  })

  it('requires details for a code with extra data', () => {
    // @ts-expect-error
    new KernelError('DEPENDENCY_CYCLE', { message: 'dependency cycle' })
  })

  it('rejects details that belong to another code', () => {
    new KernelError('DEPENDENCY_CYCLE', {
      message: 'dependency cycle',
      // @ts-expect-error
      details: { failures: [] }
    })
  })

  it('rejects details for a code without extra data', () => {
    new KernelError('INVALID_STATE', {
      message: 'invalid state',
      // @ts-expect-error
      details: { cyclePath: ['a', 'a'] }
    })
  })

  it('is assignable to Error', () => {
    const error = new KernelError('INVALID_ID', { message: 'invalid id' })

    expectTypeOf(error).toExtend<Error>()
  })
})

describe('isKernelError types', () => {
  it('does not compile with an unknown code', () => {
    const error: unknown = new Error('boom')

    // @ts-expect-error
    isKernelError(error, 'UNKNOWN_CODE')
  })

  it('narrows an unknown value to a kernel error with the given code', () => {
    const error: unknown = new Error('boom')

    if (isKernelError(error, 'DEPENDENCY_CYCLE')) {
      expectTypeOf(error).toEqualTypeOf<KernelError<'DEPENDENCY_CYCLE'>>()
      expectTypeOf(error.code).toEqualTypeOf<'DEPENDENCY_CYCLE'>()
      expectTypeOf(error.details.cyclePath).toEqualTypeOf<readonly string[]>()
    }
  })

  it('narrows an unknown value to a kernel error with any code when no code is given', () => {
    const error: unknown = new Error('boom')

    if (isKernelError(error)) {
      expectTypeOf(error).toEqualTypeOf<KernelError>()
      expectTypeOf(error.code).toEqualTypeOf<TKernelErrorCode>()
    }
  })

  it('does not narrow to a code that it is not given', () => {
    const error: unknown = new Error('boom')

    // @ts-expect-error
    isKernelError<'DEPENDENCY_CYCLE'>(error)
  })
})
