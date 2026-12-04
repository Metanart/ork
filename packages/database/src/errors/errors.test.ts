import { describe, expect, it } from 'vitest'

import { DatabaseError, isDatabaseError } from './errors.js'

describe('DatabaseError', () => {
  it('carries the code', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect(error.code).toBe('INVALID_SETTINGS')
  })

  it('carries the message', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect(error.message).toBe('path is empty')
  })

  it('carries the original cause', () => {
    const cause = new Error('unable to open database file')

    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty', cause })

    expect(error.cause).toBe(cause)
  })

  it('has no cause when none is given', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect('cause' in error).toBe(false)
  })

  it('is named DatabaseError', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect(error.name).toBe('DatabaseError')
  })

  it('is an instance of both Error and DatabaseError', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect(error).toBeInstanceOf(Error)
    expect(error).toBeInstanceOf(DatabaseError)
  })

  it('creates an error with code OPEN_FAILED that exposes the path of the database file', () => {
    const error = new DatabaseError('OPEN_FAILED', {
      message: 'the database file cannot be opened',
      details: { path: 'data/ork.sqlite' }
    })

    expect(error).toHaveProperty('details.path', 'data/ork.sqlite')
  })

  it('freezes the details', () => {
    const error = new DatabaseError('OPEN_FAILED', {
      message: 'the database file cannot be opened',
      details: { path: 'data/ork.sqlite' }
    })

    expect(error).toHaveProperty('details')
    expect(Object.isFrozen(error.details)).toBe(true)
  })

  it('is not affected by later changes to the details passed in', () => {
    const details = { path: 'data/ork.sqlite' }
    const error = new DatabaseError('OPEN_FAILED', {
      message: 'the database file cannot be opened',
      details
    })

    details.path = 'other/ork.sqlite'

    expect(error.details).toEqual({ path: 'data/ork.sqlite' })
  })

  it('exposes only the path when the details have extra properties', () => {
    const details = { path: 'data/ork.sqlite', extra: 'x' }
    const error = new DatabaseError('OPEN_FAILED', {
      message: 'the database file cannot be opened',
      details
    })

    expect(error.details).toEqual({ path: 'data/ork.sqlite' })
  })

  it('has no details for a code without extra data', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect(error.details).toBeUndefined()
  })
})

describe('isDatabaseError', () => {
  it('recognizes a database error with the given code', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect(isDatabaseError(error, 'INVALID_SETTINGS')).toBe(true)
  })

  it('does not recognize a database error with another code', () => {
    const error = new DatabaseError('INVALID_SETTINGS', { message: 'path is empty' })

    expect(isDatabaseError(error, 'NOT_READY')).toBe(false)
  })

  it('does not recognize an error that is not a database error', () => {
    const error = Object.assign(new Error('path is empty'), { code: 'INVALID_SETTINGS' })

    expect(isDatabaseError(error, 'INVALID_SETTINGS')).toBe(false)
  })

  it.each([null, undefined, 'INVALID_SETTINGS', { code: 'INVALID_SETTINGS' }])(
    'does not recognize the value %o',
    (error) => {
      expect(isDatabaseError(error, 'INVALID_SETTINGS')).toBe(false)
    }
  )
})
