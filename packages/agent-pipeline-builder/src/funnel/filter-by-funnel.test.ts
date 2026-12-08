import { describe, expect, it } from 'vitest'

import { filterByFunnel } from './filter-by-funnel.js'

describe('filterByFunnel', () => {
  it('keeps the values of the first layer that every later layer has', () => {
    const values = filterByFunnel([
      ['red', 'green', 'blue', 'white'],
      ['green', 'blue', 'white'],
      ['blue', 'white', 'black']
    ])

    expect(values).toEqual(['blue', 'white'])
  })

  it('keeps the values in the order of the first layer', () => {
    const values = filterByFunnel([
      ['white', 'red', 'blue'],
      ['blue', 'red', 'white']
    ])

    expect(values).toEqual(['white', 'red', 'blue'])
  })

  it('returns every value of a single layer', () => {
    const values = filterByFunnel([['red', 'green']])

    expect(values).toEqual(['red', 'green'])
  })

  it('returns nothing when a layer is empty', () => {
    const values = filterByFunnel([['red', 'green'], []])

    expect(values).toEqual([])
  })

  it('returns nothing when there are no layers', () => {
    const values = filterByFunnel([])

    expect(values).toEqual([])
  })

  it('returns a list of its own, not a layer', () => {
    const layer = ['red', 'green']

    const values = filterByFunnel([layer])

    expect(values).not.toBe(layer)
  })
})
