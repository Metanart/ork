import Database from 'better-sqlite3'
import type { Kysely } from 'kysely'
import { sql } from 'kysely'
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { expectDatabaseError } from '../../test/fixtures/expect-database-error.js'
import { isFileOpen } from '../../test/fixtures/open-file.js'
import { createTemporaryDirectory } from '../../test/fixtures/temporary-directory.js'

import { assertConnectionSettings, openConnection } from './connection.js'

const databaseFileName = 'ork.sqlite'

function createDatabasePath(): string {
  return join(createTemporaryDirectory(), databaseFileName)
}

function createPathInMissingDirectory(): string {
  return join(createTemporaryDirectory(), 'missing', databaseFileName)
}

function createPathOfFileThatIsNotADatabase(): string {
  const path = createDatabasePath()
  writeFileSync(path, 'x'.repeat(200))
  return path
}

async function getPragma(connection: Kysely<unknown>, pragma: string): Promise<unknown> {
  const { rows } = await sql<Record<string, unknown>>`pragma ${sql.raw(pragma)}`.execute(connection)
  return rows[0]
}

function getJournalModeOfFile(path: string): unknown {
  const database = new Database(path)
  try {
    return database.pragma('journal_mode', { simple: true })
  } finally {
    database.close()
  }
}

async function getTableNames(connection: Kysely<unknown>): Promise<readonly string[]> {
  const { rows } = await sql<{
    readonly name: string
  }>`select name from sqlite_master where type = 'table'`.execute(connection)
  return rows.map((row) => row.name)
}

type TNotesTables = {
  readonly notes__items: {
    readonly id: number
  }
}

function openConnectionFromUnknown(settings: unknown): Kysely<unknown> {
  return Reflect.apply(openConnection, undefined, [settings])
}

const invalidSettingsCases = [
  { description: 'missing settings', settings: undefined },
  { description: 'null settings', settings: null },
  { description: 'settings that are not an object', settings: ':memory:' },
  { description: 'settings without a path', settings: { dialect: 'sqlite' } },
  { description: 'settings without a dialect', settings: { path: ':memory:' } },
  {
    description: 'a dialect other than sqlite',
    settings: { dialect: 'postgres', path: ':memory:' }
  },
  { description: 'a path that is not a string', settings: { dialect: 'sqlite', path: 42 } },
  { description: 'an empty path', settings: { dialect: 'sqlite', path: '' } },
  { description: 'a path of only whitespace', settings: { dialect: 'sqlite', path: '   ' } },
  {
    description: 'a busy timeout that is not a number',
    settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: '1000' }
  },
  {
    description: 'a negative busy timeout',
    settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: -1 }
  },
  {
    description: 'a busy timeout that is not an integer',
    settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: 1.5 }
  },
  {
    description: 'a busy timeout above the largest SQLite accepts',
    settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: 2147483648 }
  },
  {
    description: 'a busy timeout that is infinite',
    settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: Number.POSITIVE_INFINITY }
  },
  {
    description: 'a busy timeout that is not a number value',
    settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: Number.NaN }
  }
]

const invalidFileSettingsCases = [
  {
    description: 'a negative busy timeout',
    createSettings: (path: string): unknown => ({ dialect: 'sqlite', path, busyTimeout: -1 })
  },
  {
    description: 'a dialect other than sqlite',
    createSettings: (path: string): unknown => ({ dialect: 'postgres', path })
  }
]

const fileThatCannotBeOpenedCases = [
  {
    description: 'a path in a directory that does not exist',
    createPath: createPathInMissingDirectory
  },
  {
    description: 'the path of a file that is not a database',
    createPath: createPathOfFileThatIsNotADatabase
  }
]

describe('openConnection', () => {
  describe('file database', () => {
    it('creates the database file when the connection is created', async () => {
      const path = createDatabasePath()

      const connection = openConnection({ dialect: 'sqlite', path })

      try {
        expect(existsSync(path)).toBe(true)
      } finally {
        await connection.destroy()
      }
    })

    it('keeps the database file open while the connection is open', async () => {
      const path = createDatabasePath()

      const connection = openConnection({ dialect: 'sqlite', path })

      try {
        expect(isFileOpen(path)).toBe(true)
      } finally {
        await connection.destroy()
      }
    })

    it('runs a query on a database file that did not exist', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      try {
        const { rows } = await sql`select 1 as answer`.execute(connection)

        expect(rows).toEqual([{ answer: 1 }])
      } finally {
        await connection.destroy()
      }
    })

    it('opens the database file in WAL mode', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      try {
        const journalMode = await getPragma(connection, 'journal_mode')

        expect(journalMode).toEqual({ journal_mode: 'wal' })
      } finally {
        await connection.destroy()
      }
    })

    it('puts the database file in WAL mode when the connection is created, before any query', async () => {
      const path = createDatabasePath()

      const connection = openConnection({ dialect: 'sqlite', path })

      try {
        expect(getJournalModeOfFile(path)).toBe('wal')
      } finally {
        await connection.destroy()
      }
    })

    it('turns foreign keys on for a file database', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      try {
        const foreignKeys = await getPragma(connection, 'foreign_keys')

        expect(foreignKeys).toEqual({ foreign_keys: 1 })
      } finally {
        await connection.destroy()
      }
    })
  })

  describe('in-memory database', () => {
    it('runs a query on an in-memory database', async () => {
      const connection = openConnection({ dialect: 'sqlite', path: ':memory:' })
      try {
        const { rows } = await sql`select 1 as answer`.execute(connection)

        expect(rows).toEqual([{ answer: 1 }])
      } finally {
        await connection.destroy()
      }
    })

    it('opens an in-memory database with no tables', async () => {
      const connection = openConnection({ dialect: 'sqlite', path: ':memory:' })
      try {
        const tableNames = await getTableNames(connection)

        expect(tableNames).toEqual([])
      } finally {
        await connection.destroy()
      }
    })

    it('gives each in-memory connection a database of its own', async () => {
      const firstConnection = openConnection({ dialect: 'sqlite', path: ':memory:' })
      const secondConnection = openConnection({ dialect: 'sqlite', path: ':memory:' })
      try {
        await sql`create table notes (id integer primary key)`.execute(firstConnection)

        const tableNames = await getTableNames(secondConnection)

        expect(tableNames).toEqual([])
      } finally {
        await firstConnection.destroy()
        await secondConnection.destroy()
      }
    })

    it('turns foreign keys on for an in-memory database', async () => {
      const connection = openConnection({ dialect: 'sqlite', path: ':memory:' })
      try {
        const foreignKeys = await getPragma(connection, 'foreign_keys')

        expect(foreignKeys).toEqual({ foreign_keys: 1 })
      } finally {
        await connection.destroy()
      }
    })
  })

  describe('busy timeout', () => {
    it('sets the busy timeout from the settings', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path, busyTimeout: 1234 })
      try {
        const busyTimeout = await getPragma(connection, 'busy_timeout')

        expect(busyTimeout).toEqual({ timeout: 1234 })
      } finally {
        await connection.destroy()
      }
    })

    it('sets a busy timeout of 5000 milliseconds when the settings have none', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      try {
        const busyTimeout = await getPragma(connection, 'busy_timeout')

        expect(busyTimeout).toEqual({ timeout: 5000 })
      } finally {
        await connection.destroy()
      }
    })

    it('sets a busy timeout of zero from the settings', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path, busyTimeout: 0 })
      try {
        const busyTimeout = await getPragma(connection, 'busy_timeout')

        expect(busyTimeout).toEqual({ timeout: 0 })
      } finally {
        await connection.destroy()
      }
    })

    it('sets the largest busy timeout SQLite accepts', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path, busyTimeout: 2147483647 })
      try {
        const busyTimeout = await getPragma(connection, 'busy_timeout')

        expect(busyTimeout).toEqual({ timeout: 2147483647 })
      } finally {
        await connection.destroy()
      }
    })

    it('sets a busy timeout of 5000 milliseconds when the busy timeout is undefined', async () => {
      const path = createDatabasePath()
      const connection = openConnectionFromUnknown({
        dialect: 'sqlite',
        path,
        busyTimeout: undefined
      })
      try {
        const busyTimeout = await getPragma(connection, 'busy_timeout')

        expect(busyTimeout).toEqual({ timeout: 5000 })
      } finally {
        await connection.destroy()
      }
    })
  })

  describe('invalid settings', () => {
    it.each(invalidSettingsCases)('rejects $description with INVALID_SETTINGS', ({ settings }) => {
      const error = captureError(() => openConnectionFromUnknown(settings))

      expectDatabaseError(error, 'INVALID_SETTINGS')
    })

    it.each(invalidFileSettingsCases)('creates no file for $description', ({ createSettings }) => {
      const directory = createTemporaryDirectory()

      captureError(() =>
        openConnectionFromUnknown(createSettings(join(directory, databaseFileName)))
      )

      expect(readdirSync(directory)).toEqual([])
    })
  })

  describe('file that cannot be opened', () => {
    it.each(fileThatCannotBeOpenedCases)(
      'rejects $description with OPEN_FAILED',
      ({ createPath }) => {
        const path = createPath()

        const error = captureError(() => openConnection({ dialect: 'sqlite', path }))

        expectDatabaseError(error, 'OPEN_FAILED')
      }
    )

    it.each(fileThatCannotBeOpenedCases)(
      'gives the path in the details of OPEN_FAILED for $description',
      ({ createPath }) => {
        const path = createPath()

        const error = captureError(() => openConnection({ dialect: 'sqlite', path }))

        expectDatabaseError(error, 'OPEN_FAILED')
        expect(error).toHaveProperty('details.path', path)
      }
    )

    it('gives the error of the driver as the cause for a path in a directory that does not exist', () => {
      const path = createPathInMissingDirectory()
      const driverError = captureError(() => new Database(path))

      const error = captureError(() => openConnection({ dialect: 'sqlite', path }))

      expectDatabaseError(error, 'OPEN_FAILED')
      expect(error.cause).toStrictEqual(driverError)
    })

    it('gives the error of the driver as the cause for a file that is not a database', () => {
      const path = createPathOfFileThatIsNotADatabase()

      const error = captureError(() => openConnection({ dialect: 'sqlite', path }))

      expectDatabaseError(error, 'OPEN_FAILED')
      expect(error.cause).toBeInstanceOf(Database.SqliteError)
      expect(error.cause).toHaveProperty('code', 'SQLITE_NOTADB')
    })

    it('creates no directory for a path in a directory that does not exist', () => {
      const path = createPathInMissingDirectory()

      captureError(() => openConnection({ dialect: 'sqlite', path }))

      expect(existsSync(dirname(path))).toBe(false)
    })

    it('leaves the file closed when it is not a database', () => {
      const path = createPathOfFileThatIsNotADatabase()

      captureError(() => openConnection({ dialect: 'sqlite', path }))

      expect(isFileOpen(path)).toBe(false)
    })
  })

  describe('closing', () => {
    it('releases the database file when a connection that ran no query is closed', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })

      await connection.destroy()

      expect(isFileOpen(path)).toBe(false)
    })

    it('releases the database file when a connection that ran a query is closed', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      await sql`select 1`.execute(connection)

      await connection.destroy()

      expect(isFileOpen(path)).toBe(false)
    })

    it('releases the database file when a connection derived from it is closed', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      try {
        await connection.withTables<TNotesTables>().destroy()

        expect(isFileOpen(path)).toBe(false)
      } finally {
        await connection.destroy()
      }
    })

    it('rejects a query after the connection is closed', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      await connection.destroy()

      const querying = sql`select 1`.execute(connection)

      await expect(querying).rejects.toBeInstanceOf(Error)
    })

    it('closes a closed connection again without throwing', async () => {
      const path = createDatabasePath()
      const connection = openConnection({ dialect: 'sqlite', path })
      await connection.destroy()

      const closingAgain = connection.destroy()

      await expect(closingAgain).resolves.toBeUndefined()
    })
  })
})

describe('assertConnectionSettings', () => {
  it.each(invalidSettingsCases)('rejects $description with INVALID_SETTINGS', ({ settings }) => {
    const error = captureError(() => {
      assertConnectionSettings(settings)
    })

    expectDatabaseError(error, 'INVALID_SETTINGS')
  })

  it.each(invalidFileSettingsCases)('creates no file for $description', ({ createSettings }) => {
    const directory = createTemporaryDirectory()

    captureError(() => {
      assertConnectionSettings(createSettings(join(directory, databaseFileName)))
    })

    expect(readdirSync(directory)).toEqual([])
  })

  it.each([
    { description: 'settings with :memory:', settings: { dialect: 'sqlite', path: ':memory:' } },
    {
      description: 'settings with a busy timeout of zero',
      settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: 0 }
    },
    {
      description: 'settings with the largest busy timeout SQLite accepts',
      settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: 2147483647 }
    },
    {
      description: 'settings with an undefined busy timeout',
      settings: { dialect: 'sqlite', path: ':memory:', busyTimeout: undefined }
    }
  ])('accepts $description', ({ settings }) => {
    const error = captureError(() => {
      assertConnectionSettings(settings)
    })

    expect(error).toBeUndefined()
  })

  it('accepts a path in a directory that does not exist', () => {
    const path = createPathInMissingDirectory()

    const error = captureError(() => {
      assertConnectionSettings({ dialect: 'sqlite', path })
    })

    expect(error).toBeUndefined()
  })

  it('creates no file when it checks valid settings', () => {
    const directory = createTemporaryDirectory()

    assertConnectionSettings({ dialect: 'sqlite', path: join(directory, databaseFileName) })

    expect(readdirSync(directory)).toEqual([])
  })
})
