import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { type Browser, chromium, type Page } from '@playwright/test'

import { BasePage } from './base-page.js'
import { BasePageLocators } from './base-page-locators.js'

class LoginPage extends BasePage<BasePageLocators> {
  public constructor(page: Page) {
    super(page, new BasePageLocators(page), '/login')
  }

  public async waitForReady(): Promise<void> {
    await this.page.locator('input').waitFor()
  }

  public async submit(text: string): Promise<void> {
    const input = this.page.locator('input')
    await this.click(input)
    await this.fill(input, text)
    await this.pressEnter(input)
  }
}

let browser: Browser

beforeAll(async () => {
  vi.stubEnv('BASE_URL', 'http://app.test')
  browser = await chromium.launch()
})

afterAll(async () => {
  await browser.close()
  vi.unstubAllEnvs()
})

async function createLoginPage() {
  const page = await browser.newPage()
  await page.route('http://app.test/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<form action="/done"><input name="user"></form>'
    })
  )
  return { page, loginPage: new LoginPage(page) }
}

describe('BasePage', () => {
  it('opens its route and waits until ready', async () => {
    const { page, loginPage } = await createLoginPage()

    await loginPage.openAndWaitForReady()

    expect(page.url()).toBe('http://app.test/login')
    await expect(loginPage.expectOpen()).resolves.toBeUndefined()
  })

  it('is not open on another route', async () => {
    const { page, loginPage } = await createLoginPage()

    await page.goto('http://app.test/other')

    await expect(loginPage.expectNotOpen()).resolves.toBeUndefined()
  })

  it('clicks, fills and presses keys', async () => {
    const { page, loginPage } = await createLoginPage()
    await loginPage.open()

    await loginPage.submit('sam')

    await page.waitForURL('http://app.test/done?user=sam')
    expect(page.url()).toBe('http://app.test/done?user=sam')
  })
})
