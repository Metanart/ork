import { describe, expectTypeOf, it } from 'vitest'

import type { IConnectionSettings } from './connection/connection.js'
import type {
  IDatabaseErrorDetailsByCode,
  TDatabaseErrorCode,
  TDatabaseErrorDetails,
  TDatabaseErrorOptions
} from './errors/errors.js'
import type * as database from './index.js'

describe('@metanart/database entry point types', () => {
  it('exports the connection settings type', () => {
    expectTypeOf<database.IConnectionSettings>().toEqualTypeOf<IConnectionSettings>()
  })

  it('exports the error code type', () => {
    expectTypeOf<database.TDatabaseErrorCode>().toEqualTypeOf<TDatabaseErrorCode>()
  })

  it('exports the error options type', () => {
    expectTypeOf<database.TDatabaseErrorOptions<'OPEN_FAILED'>>().toEqualTypeOf<
      TDatabaseErrorOptions<'OPEN_FAILED'>
    >()
  })

  it('exports the error details type', () => {
    expectTypeOf<database.TDatabaseErrorDetails<'OPEN_FAILED'>>().toEqualTypeOf<
      TDatabaseErrorDetails<'OPEN_FAILED'>
    >()
  })

  it('exports the error details by code', () => {
    expectTypeOf<database.IDatabaseErrorDetailsByCode>().toEqualTypeOf<IDatabaseErrorDetailsByCode>()
  })
})
