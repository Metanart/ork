import { assert, expect } from 'vitest'

import type { TDatabaseErrorCode } from '../../src/errors/errors.js'
import { DatabaseError, isDatabaseError } from '../../src/errors/errors.js'

export function expectDatabaseError<GCode extends TDatabaseErrorCode>(
  error: unknown,
  code: GCode
): asserts error is DatabaseError<GCode> {
  expect(error, `expected a database error, got ${String(error)}`).toBeInstanceOf(DatabaseError)
  expect(error).toHaveProperty('code', code)
  assert(isDatabaseError(error, code))
}
