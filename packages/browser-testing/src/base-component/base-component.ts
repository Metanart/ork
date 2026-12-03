import { expect } from '@playwright/test'

import { createMessage } from '../message/message.js'

import type { BaseComponentLocators } from './base-component-locators.js'

export class BaseComponent<GLocators extends BaseComponentLocators> {
  public readonly name: string
  public readonly locators: GLocators

  public constructor(locators: GLocators, name?: string) {
    this.name = name || this.constructor.name
    this.locators = locators
  }

  public async waitForVisible(timeout?: number): Promise<void> {
    await this.locators.root.waitFor({
      state: 'visible',
      ...(timeout === undefined ? {} : { timeout })
    })
  }

  public async expectVisible(): Promise<void> {
    await expect(this.locators.root, this.createMessage('Is visible')).toBeVisible()
  }

  public async expectHidden(): Promise<void> {
    await expect(this.locators.root, this.createMessage('Is hidden')).toBeHidden()
  }

  public createMessage(message: string): string {
    return createMessage(this.name, message)
  }
}
