import type { Page } from '@playwright/test'

import { createMessage } from '../message/message.js'

export class BaseFlow {
  public readonly name: string
  protected readonly page: Page

  public constructor(page: Page, name?: string) {
    this.page = page
    this.name = name || this.constructor.name
  }

  public createMessage(message: string): string {
    return createMessage(this.name, message)
  }
}
