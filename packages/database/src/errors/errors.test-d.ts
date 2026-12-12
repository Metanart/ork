import { describe, expectTypeOf, it } from 'vitest'

import type { TDatabaseErrorCode } from './errors.js'
import { DatabaseError, isDatabaseError } from './errors.js'

declare const thrown: unknown

describe('TDatabaseErrorCode', () => {
  it('is the closed set of codes of the epic', () => {
    expectTypeOf<TDatabaseErrorCode>().toEqualTypeOf<
      'INVALID_SETTINGS' | 'OPEN_FAILED' | 'MIGRATION_FAILED' | 'NOT_READY'
    >()
  })
})

describe('DatabaseError', () => {
  it('keeps the literal type of its code', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expectTypeOf(error.code).toEqualTypeOf<'INVALID_SETTINGS'>()
  })

  it('rejects a code outside the closed set', () => {
    // @ts-expect-error
    new DatabaseError('UNKNOWN_CODE', { message: 'unknown' })
  })

  it('requires a message', () => {
    // @ts-expect-error
    new DatabaseError('INVALID_SETTINGS', {})
  })

  it('types the details of OPEN_FAILED as the path of the database file', () => {
    const error = new DatabaseError('OPEN_FAILED', {
      message: 'the database file cannot be opened',
      details: { path: 'data/ork.sqlite' }
    })

    expectTypeOf(error.details).toEqualTypeOf<{ readonly path: string }>()
  })

  it('requires details for OPEN_FAILED', () => {
    // @ts-expect-error
    new DatabaseError('OPEN_FAILED', { message: 'the database file cannot be opened' })
  })

  it('requires the path in the details of OPEN_FAILED', () => {
    new DatabaseError('OPEN_FAILED', {
      message: 'the database file cannot be opened',
      // @ts-expect-error
      details: {}
    })
  })

  it('has no details for a code without extra data', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expectTypeOf(error.details).toEqualTypeOf<undefined>()
  })

  it('rejects details for a code without extra data', () => {
    new DatabaseError('INVALID_SETTINGS', {
      message: 'path is empty',
      // @ts-expect-error
      details: { path: 'data/ork.sqlite' }
    })
  })
})

describe('isDatabaseError', () => {
  it('narrows an unknown value to a database error with the given code', () => {
    if (isDatabaseError(thrown, 'INVALID_SETTINGS')) {
      expectTypeOf(thrown).toEqualTypeOf<DatabaseError<'INVALID_SETTINGS'>>()
    }
  })

  it('narrows to a database error whose details carry the path for OPEN_FAILED', () => {
    if (isDatabaseError(thrown, 'OPEN_FAILED')) {
      expectTypeOf(thrown.details.path).toEqualTypeOf<string>()
    }
  })
})
