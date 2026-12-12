import type { Kysely } from 'kysely'
import { assertType, describe, expectTypeOf, it } from 'vitest'

import type { IConnectionSettings } from './connection.js'
import { assertConnectionSettings, openConnection } from './connection.js'

declare const unknownSettings: unknown

interface INotesDatabase {
  readonly notes__items: {
    readonly id: number
    readonly title: string
  }
}

describe('IConnectionSettings', () => {
  it('accepts the sqlite dialect with a path', () => {
    assertType<IConnectionSettings>({ dialect: 'sqlite', path: ':memory:' })
  })

  it('accepts a busy timeout in milliseconds', () => {
    assertType<IConnectionSettings>({ dialect: 'sqlite', path: ':memory:', busyTimeout: 1234 })
  })

  it('accepts only the sqlite dialect', () => {
    expectTypeOf<IConnectionSettings['dialect']>().toEqualTypeOf<'sqlite'>()
  })

  it('rejects another dialect', () => {
    // @ts-expect-error
    assertType<IConnectionSettings>({ dialect: 'postgres', path: ':memory:' })
  })

  it('requires a path', () => {
    // @ts-expect-error
    assertType<IConnectionSettings>({ dialect: 'sqlite' })
  })

  it('rejects a busy timeout that is not a number', () => {
    // @ts-expect-error
    assertType<IConnectionSettings>({ dialect: 'sqlite', path: ':memory:', busyTimeout: '1234' })
  })
})

describe('openConnection', () => {
  it('rejects settings with another dialect', () => {
    // @ts-expect-error
    openConnection({ dialect: 'postgres', path: ':memory:' })
  })

  it('returns a Kysely instance typed to the given tables', () => {
    expectTypeOf(openConnection<INotesDatabase>).returns.toEqualTypeOf<Kysely<INotesDatabase>>()
  })

  it('takes the connection settings', () => {
    expectTypeOf(openConnection).parameter(0).toEqualTypeOf<IConnectionSettings>()
  })
})

describe('assertConnectionSettings', () => {
  it('takes a value of any type', () => {
    expectTypeOf(assertConnectionSettings).parameter(0).toEqualTypeOf<unknown>()
  })

  it('returns nothing', () => {
    expectTypeOf(assertConnectionSettings).returns.toEqualTypeOf<void>()
  })

  it('narrows an unknown value to connection settings', () => {
    const settings = unknownSettings

    assertConnectionSettings(settings)

    expectTypeOf(settings).toEqualTypeOf<IConnectionSettings>()
  })
})
