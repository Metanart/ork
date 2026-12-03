import type { Locator } from '@playwright/test'

export class BaseComponentLocators {
  public root: Locator

  public constructor(root: Locator) {
    if (!root) {
      throw new Error(`Root element not found for the ${this.constructor.name} component`)
    }

    this.root = root
  }
}
