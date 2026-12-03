import type { Page } from '@playwright/test'

export class BasePageLocators {
  public page: Page

  public constructor(page: Page) {
    if (!page) {
      throw new Error(`Root element not found for the ${this.constructor.name} component`)
    }

    this.page = page
  }
}
