export type { IConnectionSettings } from './connection/connection.js'
export { assertConnectionSettings, openConnection } from './connection/connection.js'
export type {
  IDatabaseErrorDetailsByCode,
  TDatabaseErrorCode,
  TDatabaseErrorDetails,
  TDatabaseErrorOptions
} from './errors/errors.js'
export { DatabaseError, isDatabaseError } from './errors/errors.js'
