import { describe, expect, it } from 'vitest'

import { createMessage } from './message.js'

describe('createMessage', () => {
  it('prefixes the message with the name', () => {
    expect(createMessage('LoginPage', 'Is visible')).toBe('[LoginPage] Is visible')
  })
})
