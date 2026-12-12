import Database from 'better-sqlite3'
import { Kysely, SqliteDialect } from 'kysely'

import { DatabaseError } from '../errors/errors.js'

export interface IConnectionSettings {
  readonly dialect: 'sqlite'
  readonly path: string
  readonly busyTimeout?: number
}

const defaultBusyTimeout = 5000
const largestBusyTimeout = 2147483647

function createInvalidSettingsError(message: string): DatabaseError<'INVALID_SETTINGS'> {
  return new DatabaseError('INVALID_SETTINGS', { message })
}

export function assertConnectionSettings(
  settings: unknown
): asserts settings is IConnectionSettings {
  if (typeof settings !== 'object' || settings === null) {
    throw createInvalidSettingsError('connection settings must be an object')
  }
  if (!('dialect' in settings) || settings.dialect !== 'sqlite') {
    throw createInvalidSettingsError('the dialect of the connection must be sqlite')
  }
  if (!('path' in settings) || typeof settings.path !== 'string' || settings.path.trim() === '') {
    throw createInvalidSettingsError(
      'the path of the connection must be a string that is not blank'
    )
  }
  if ('busyTimeout' in settings && settings.busyTimeout !== undefined) {
    const { busyTimeout } = settings
    if (
      typeof busyTimeout !== 'number' ||
      !Number.isInteger(busyTimeout) ||
      busyTimeout < 0 ||
      busyTimeout > largestBusyTimeout
    ) {
      throw createInvalidSettingsError(
        `the busy timeout must be an integer from 0 to ${String(largestBusyTimeout)}`
      )
    }
  }
}

function openDatabase(path: string, busyTimeout: number): Database.Database {
  let database: Database.Database | undefined
  try {
    database = new Database(path, { timeout: busyTimeout })
    database.pragma('journal_mode = WAL')
    database.pragma('foreign_keys = ON')
    return database
  } catch (error) {
    database?.close()
    throw new DatabaseError('OPEN_FAILED', {
      message: 'the database file cannot be opened',
      details: { path },
      cause: error
    })
  }
}

export function openConnection<GDatabase>(settings: IConnectionSettings): Kysely<GDatabase> {
  assertConnectionSettings(settings)
  const busyTimeout = settings.busyTimeout ?? defaultBusyTimeout
  const database = openDatabase(settings.path, busyTimeout)
  const connection = new Kysely<GDatabase>({ dialect: new SqliteDialect({ database }) })
  void connection.connection().execute(async () => undefined)
  return connection
}
