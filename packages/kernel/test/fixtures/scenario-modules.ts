import type { IModuleContext, IModuleContribution, IModuleDefinition } from '../../src/index.js'
import { createEventKey, createExtensionPointKey, createServiceKey } from '../../src/index.js'

import type { ICallJournal } from './call-journal.js'

export interface IMenuItem {
  readonly title: string
}

export interface IUserDirectory {
  readonly getName: (userId: string) => string
}

export interface IInvoiceDesk {
  readonly describeInvoice: (invoiceId: string, userId: string) => string
  readonly payInvoice: (invoiceId: string, userId: string) => Promise<void>
}

export interface IInvoicePaid {
  readonly invoiceId: string
  readonly userName: string
}

export interface INotificationInbox {
  readonly listNotifications: () => readonly string[]
}

export interface INavigation {
  readonly readMenu: () => readonly IModuleContribution<IMenuItem>[]
}

export const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
export const navigationKey = createServiceKey<INavigation>('shell.navigation')
export const userDirectoryKey = createServiceKey<IUserDirectory>('users.directory')
export const invoiceDeskKey = createServiceKey<IInvoiceDesk>('billing.invoice-desk')
export const invoicePaidKey = createEventKey<IInvoicePaid>('billing.invoice-paid')
export const notificationInboxKey = createServiceKey<INotificationInbox>('notifications.inbox')

const userNamesById: ReadonlyMap<string, string> = new Map([
  ['user-1', 'Ada'],
  ['user-2', 'Grace']
])

function getUserName(userId: string): string {
  const userName = userNamesById.get(userId)
  if (userName === undefined) {
    throw new Error(`Unknown user ${userId}`)
  }
  return userName
}

function createShellModule(journal: ICallJournal): IModuleDefinition<IModuleContext> {
  return journal.defineModule({
    id: 'shell',
    register: (context) => {
      context.extensionPoints.declare(menuKey)
      context.services.provide(navigationKey, {
        readMenu: () => context.extensionPoints.read(menuKey)
      })
    }
  })
}

function createUsersModule(journal: ICallJournal): IModuleDefinition<IModuleContext> {
  return journal.defineModule({
    id: 'users',
    dependsOn: ['shell'],
    register: (context) => {
      context.services.provide(userDirectoryKey, { getName: getUserName })
      context.extensionPoints.contribute(menuKey, { title: 'Users' })
    }
  })
}

function createBillingModule(journal: ICallJournal): IModuleDefinition<IModuleContext> {
  return journal.defineModule({
    id: 'billing',
    dependsOn: ['users', 'shell'],
    register: (context) => {
      const userDirectory = context.services.get(userDirectoryKey)
      context.services.provide(invoiceDeskKey, {
        describeInvoice: (invoiceId, userId) =>
          `Invoice ${invoiceId} for ${userDirectory.getName(userId)}`,
        payInvoice: (invoiceId, userId) =>
          context.eventBus.publish(invoicePaidKey, {
            invoiceId,
            userName: userDirectory.getName(userId)
          })
      })
      context.extensionPoints.contribute(menuKey, { title: 'Invoices' })
      context.extensionPoints.contribute(menuKey, { title: 'Payments' })
    }
  })
}

function createNotificationsModule(journal: ICallJournal): IModuleDefinition<IModuleContext> {
  const notifications: string[] = []
  return journal.defineModule({
    id: 'notifications',
    dependsOn: ['billing', 'shell'],
    register: (context) => {
      context.eventBus.subscribe(invoicePaidKey, (payload) => {
        notifications.push(`${payload.userName} paid invoice ${payload.invoiceId}`)
      })
      context.services.provide(notificationInboxKey, {
        listNotifications: () => [...notifications]
      })
      context.extensionPoints.contribute(menuKey, { title: 'Notifications' })
    }
  })
}

export function createScenarioModules(
  journal: ICallJournal
): readonly IModuleDefinition<IModuleContext>[] {
  return [
    createNotificationsModule(journal),
    createBillingModule(journal),
    createUsersModule(journal),
    createShellModule(journal)
  ]
}
