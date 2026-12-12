import { describe, expect, it } from 'vitest'

import * as database from './index.js'

const approvedValueExports: readonly string[] = [
  'DatabaseError',
  'assertConnectionSettings',
  'openConnection',
  'isDatabaseError'
]

describe('@metanart/database export list', () => {
  it('exports exactly the approved values', () => {
    const valueExports = Object.keys(database)

    expect([...valueExports].sort()).toEqual([...approvedValueExports].sort())
  })
})
