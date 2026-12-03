import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { type Browser, chromium } from '@playwright/test'

import { BaseComponent } from './base-component.js'
import { BaseComponentLocators } from './base-component-locators.js'

let browser: Browser

beforeAll(async () => {
  browser = await chromium.launch()
})

afterAll(async () => {
  await browser.close()
})

async function createComponent(markup: string) {
  const page = await browser.newPage()
  await page.setContent(markup)
  return new BaseComponent(new BaseComponentLocators(page.locator('#root')))
}

describe('BaseComponent', () => {
  it('accepts a visible root', async () => {
    const component = await createComponent('<div id="root">Ready</div>')

    await component.waitForVisible()
    await expect(component.expectVisible()).resolves.toBeUndefined()
  })

  it('accepts a hidden root', async () => {
    const component = await createComponent('<div id="root" hidden>Ready</div>')

    await expect(component.expectHidden()).resolves.toBeUndefined()
  })

  it('rejects waiting for a root that stays hidden', async () => {
    const component = await createComponent('<div id="root" hidden>Ready</div>')

    await expect(component.waitForVisible(100)).rejects.toThrow(Error)
  })
})
