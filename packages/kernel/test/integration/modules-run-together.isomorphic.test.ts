import { describe, expect, it } from 'vitest'

import type { IKernel } from '../../src/index.js'
import { createKernel } from '../../src/index.js'
import type { ICallJournal } from '../fixtures/call-journal.js'
import { createCallJournal } from '../fixtures/call-journal.js'
import {
  createScenarioModules,
  invoiceDeskKey,
  navigationKey,
  notificationInboxKey
} from '../fixtures/scenario-modules.js'

interface IScenario {
  readonly journal: ICallJournal
  readonly kernel: IKernel
}

function createScenario(): IScenario {
  const journal = createCallJournal()
  const kernel = createKernel({ modules: createScenarioModules(journal) })
  return { journal, kernel }
}

async function startScenario(): Promise<IScenario> {
  const scenario = createScenario()
  await scenario.kernel.start()
  return scenario
}

describe('users, billing, notifications and shell modules on one kernel', () => {
  it('registers all modules and then starts them in dependency order', async () => {
    const { journal, kernel } = createScenario()

    await kernel.start()

    expect(journal.entries).toEqual([
      'register shell',
      'register users',
      'register billing',
      'register notifications',
      'start shell',
      'start users',
      'start billing',
      'start notifications'
    ])
  })

  it('is running after the start', async () => {
    const { kernel } = createScenario()

    await kernel.start()

    expect(kernel.getState()).toBe('running')
  })

  it('lets billing use the user directory that the users module provided', async () => {
    const { kernel } = await startScenario()

    const description = kernel.getService(invoiceDeskKey).describeInvoice('invoice-1', 'user-1')

    expect(description).toBe('Invoice invoice-1 for Ada')
  })

  it('delivers an invoice paid in billing to the notifications module', async () => {
    const { kernel } = await startScenario()

    await kernel.getService(invoiceDeskKey).payInvoice('invoice-1', 'user-2')

    expect(kernel.getService(notificationInboxKey).listNotifications()).toEqual([
      'Grace paid invoice invoice-1'
    ])
  })

  it('lets the shell read the menu items of the other modules in module order', async () => {
    const { kernel } = await startScenario()

    const menu = kernel.getService(navigationKey).readMenu()

    expect(menu).toEqual([
      { moduleId: 'users', contribution: { title: 'Users' } },
      { moduleId: 'billing', contribution: { title: 'Invoices' } },
      { moduleId: 'billing', contribution: { title: 'Payments' } },
      { moduleId: 'notifications', contribution: { title: 'Notifications' } }
    ])
  })

  it('stops the modules in reverse dependency order', async () => {
    const { journal, kernel } = await startScenario()

    await kernel.stop()

    expect(journal.entries.filter((entry) => entry.startsWith('stop '))).toEqual([
      'stop notifications',
      'stop billing',
      'stop users',
      'stop shell'
    ])
  })

  it('is stopped after the stop', async () => {
    const { kernel } = await startScenario()

    await kernel.stop()

    expect(kernel.getState()).toBe('stopped')
  })
})
