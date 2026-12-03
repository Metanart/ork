import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { type Browser, chromium } from '@playwright/test'

import { BaseFlow } from './base-flow.js'

let browser: Browser

beforeAll(async () => {
  browser = await chromium.launch()
})

afterAll(async () => {
  await browser.close()
})

describe('BaseFlow', () => {
  it('names messages after the class by default', async () => {
    const flow = new BaseFlow(await browser.newPage())

    expect(flow.createMessage('Done')).toBe('[BaseFlow] Done')
  })

  it('uses the given name', async () => {
    const flow = new BaseFlow(await browser.newPage(), 'Checkout')

    expect(flow.createMessage('Done')).toBe('[Checkout] Done')
  })
})
