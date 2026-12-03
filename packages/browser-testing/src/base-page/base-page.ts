import { expect, type Locator, type Page } from '@playwright/test'

import { createMessage } from '../message/message.js'
import type { TRoute } from '../route/route.js'
import { TIMEOUTS } from '../timeouts/timeouts.js'
import { buildFullUrl, normalizePath } from '../url/url.js'

import type { BasePageLocators } from './base-page-locators.js'

export abstract class BasePage<GLocators extends BasePageLocators> {
  public readonly name: string
  public readonly rootRoute: TRoute
  public readonly page: Page
  public readonly locators: GLocators

  protected constructor(page: Page, locators: GLocators, rootRoute: TRoute, name?: string) {
    this.page = page
    this.locators = locators
    this.rootRoute = rootRoute
    this.name = name || this.constructor.name
  }

  private get fullUrl(): string {
    return buildFullUrl(this.rootRoute)
  }

  private get expectedPath(): string {
    return normalizePath(new URL(this.fullUrl).pathname)
  }

  private matchesUrl(url: URL): boolean {
    return normalizePath(url.pathname) === this.expectedPath
  }

  public async open(): Promise<void> {
    await this.page.goto(this.fullUrl)
  }

  public async waitForOpen(): Promise<void> {
    await this.page.waitForURL((url) => this.matchesUrl(url))
  }

  public async expectOpen(): Promise<void> {
    await expect(this.page).toHaveURL((url) => this.matchesUrl(url), {
      timeout: TIMEOUTS.SHORT
    })
  }

  public async expectNotOpen(): Promise<void> {
    await expect(this.page).not.toHaveURL((url) => this.matchesUrl(url), {
      timeout: TIMEOUTS.SHORT
    })
  }

  public abstract waitForReady(): Promise<void>

  public async waitForOpenAndReady(): Promise<void> {
    await this.waitForOpen()
    await this.waitForReady()
  }

  public async openAndWaitForReady(): Promise<void> {
    await this.open()
    await this.waitForOpen()
    await this.waitForReady()
  }

  protected async goto(path: TRoute): Promise<void> {
    const url = buildFullUrl(path)
    await this.page.goto(url)
  }

  protected async click(locator: Locator): Promise<void> {
    await locator.click()
  }

  protected async fill(locator: Locator, text: string): Promise<void> {
    await locator.fill(text)
  }

  protected async pressKey(key: string, locator?: Locator): Promise<void> {
    if (locator) {
      await locator.press(key)
      return
    }

    await this.page.keyboard.press(key)
  }

  protected async pressEnter(locator?: Locator): Promise<void> {
    await this.pressKey('Enter', locator)
  }

  public createMessage(message: string): string {
    return createMessage(this.constructor.name, message)
  }
}
