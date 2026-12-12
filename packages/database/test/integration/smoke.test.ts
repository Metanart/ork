import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'

describe('better-sqlite3', () => {
  it('opens an in-memory database and runs a query', () => {
    const database = new Database(':memory:')
    try {
      expect(database.open).toBe(true)
      expect(database.prepare('select 1 as value').get()).toEqual({ value: 1 })
    } finally {
      database.close()
    }
  })
})
