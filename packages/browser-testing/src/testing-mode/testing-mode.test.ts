import { describe, expect, it } from 'vitest'

import { resolveTestingModeConfig } from './testing-mode.js'

describe('resolveTestingModeConfig', () => {
  it('returns the config of the mode', () => {
    expect(resolveTestingModeConfig({ TESTING_MODE: 'CI' })).toEqual({
      retries: 1,
      workers: 8,
      headless: true,
      video: 'retain-on-failure',
      screenshot: 'only-on-failure',
      trace: 'on-first-retry'
    })
  })

  it('throws when the mode is missing', () => {
    expect(() => resolveTestingModeConfig({})).toThrow(Error)
  })

  it.each(['FAST', 'toString'])('throws for the unknown mode %s', (mode) => {
    expect(() => resolveTestingModeConfig({ TESTING_MODE: mode })).toThrow(Error)
  })
})
