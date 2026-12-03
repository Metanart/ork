import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildFullUrl, normalizePath } from './url.js'

describe('buildFullUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('joins the route to BASE_URL', () => {
    vi.stubEnv('BASE_URL', 'http://app.test')

    expect(buildFullUrl('/login')).toBe('http://app.test/login')
  })

  it('throws when BASE_URL is not set', () => {
    vi.stubEnv('BASE_URL', '')

    expect(() => buildFullUrl('/login')).toThrow(Error)
  })
})

describe('normalizePath', () => {
  it('removes a trailing slash', () => {
    expect(normalizePath('/login/')).toBe('/login')
  })

  it('keeps the root path', () => {
    expect(normalizePath('/')).toBe('/')
  })
})
