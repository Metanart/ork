import { describe, expect, it } from 'vitest'

import * as databaseSources from '../../../../packages/database/src/index.js'
import * as kernelSources from '../../../../packages/kernel/src/index.js'

describe('workspace packages', () => {
  it('resolves @metanart/kernel and @metanart/database from a module', async () => {
    const kernel = await import('@metanart/kernel')
    const database = await import('@metanart/database')

    expect(kernel.createKernel).toBeTypeOf('function')
    expect(database).toBeTypeOf('object')
  })

  it('resolves @metanart/kernel and @metanart/database to their sources, not to dist', async () => {
    const kernel = await import('@metanart/kernel')
    const database = await import('@metanart/database')

    expect(kernel).toBe(kernelSources)
    expect(database).toBe(databaseSources)
  })
})
