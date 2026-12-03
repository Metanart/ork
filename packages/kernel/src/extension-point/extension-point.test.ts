import { describe, expect, it } from 'vitest'

import { captureError } from '../../test/fixtures/capture-error.js'
import { expectKernelError } from '../../test/fixtures/expect-kernel-error.js'
import {
  createActingModule,
  moveStateHolderFromRegisteringTo,
  moveStateHolderTo
} from '../../test/fixtures/kernel-fixture.js'
import type { IKernelStateHolder, TKernelState } from '../kernel-state/kernel-state.js'
import { createKernelStateHolder } from '../kernel-state/kernel-state.js'
import { createExtensionPointKey } from '../keys/keys.js'

import type { IExtensionPointRegistry } from './extension-point.js'
import { createExtensionPointRegistry } from './extension-point.js'

interface IMenuItem {
  readonly title: string
}

const shellModule = createActingModule('shell')
const usersModule = createActingModule('users', 'shell')
const billingModule = createActingModule('billing', 'users', 'shell')
const auditModule = createActingModule('audit')
const reportsModule = createActingModule('reports', 'billing')

const statesAfterRegistering: readonly TKernelState[] = [
  'starting',
  'running',
  'stopping',
  'stopped'
]

interface ITestRegistry {
  readonly stateHolder: IKernelStateHolder
  readonly registry: IExtensionPointRegistry
}

function createTestRegistry(): ITestRegistry {
  const stateHolder = createKernelStateHolder()
  const registry = createExtensionPointRegistry({ stateHolder })
  stateHolder.transitionTo('registering')
  return { stateHolder, registry }
}

function createMenuItem(title: string): IMenuItem {
  return { title }
}

describe('createExtensionPointRegistry', () => {
  describe('main scenario', () => {
    it('gives the owner the contributions of a module that depends on the owner', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      const users = registry.createModuleExtensionPoints(usersModule)
      const usersItem = createMenuItem('Users')
      shell.declare(menuKey)
      users.contribute(menuKey, usersItem)
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions.map((moduleContribution) => moduleContribution.contribution)).toEqual([
        usersItem
      ])
    })

    it('returns the contributed object itself', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      const users = registry.createModuleExtensionPoints(usersModule)
      const usersItem = createMenuItem('Users')
      shell.declare(menuKey)
      users.contribute(menuKey, usersItem)
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions[0]?.contribution).toBe(usersItem)
    })

    it('gives the owner the contributions of several modules that depend on the owner', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      registry
        .createModuleExtensionPoints(billingModule)
        .contribute(menuKey, createMenuItem('Invoices'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(
        contributions.map((moduleContribution) => moduleContribution.contribution.title)
      ).toEqual(['Users', 'Invoices'])
    })

    it('lets the owner contribute to its own extension point', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      shell.contribute(menuKey, createMenuItem('Home'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'shell', contribution: createMenuItem('Home') }])
    })

    it('lets a module that depends on the owner read the extension point', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      const users = registry.createModuleExtensionPoints(usersModule)
      users.contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')

      const contributions = users.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })

    it('puts the source module id on each contribution', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      registry
        .createModuleExtensionPoints(billingModule)
        .contribute(menuKey, createMenuItem('Invoices'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([
        { moduleId: 'users', contribution: createMenuItem('Users') },
        { moduleId: 'billing', contribution: createMenuItem('Invoices') }
      ])
    })

    it('returns an empty list for a declared extension point without contributions', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([])
    })

    it('keeps the contributions of each extension point separate', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const toolbarKey = createExtensionPointKey<IMenuItem>('shell.toolbar')
      const shell = registry.createModuleExtensionPoints(shellModule)
      const users = registry.createModuleExtensionPoints(usersModule)
      shell.declare(menuKey)
      shell.declare(toolbarKey)
      users.contribute(menuKey, createMenuItem('Users'))
      users.contribute(toolbarKey, createMenuItem('Add user'))
      stateHolder.transitionTo('starting')

      const menuContributions = shell.read(menuKey)
      const toolbarContributions = shell.read(toolbarKey)

      expect(menuContributions).toEqual([
        { moduleId: 'users', contribution: createMenuItem('Users') }
      ])
      expect(toolbarContributions).toEqual([
        { moduleId: 'users', contribution: createMenuItem('Add user') }
      ])
    })

    it('keeps the contributions of each registry separate', () => {
      const first = createTestRegistry()
      const second = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      first.registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      second.registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      first.registry
        .createModuleExtensionPoints(usersModule)
        .contribute(menuKey, createMenuItem('Users'))
      second.stateHolder.transitionTo('starting')

      const contributions = second.registry.createModuleExtensionPoints(shellModule).read(menuKey)

      expect(contributions).toEqual([])
    })
  })

  describe('order of contributions', () => {
    it('orders contributions within a module by contribution order', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      const users = registry.createModuleExtensionPoints(usersModule)
      shell.declare(menuKey)
      users.contribute(menuKey, createMenuItem('Users'))
      users.contribute(menuKey, createMenuItem('Roles'))
      users.contribute(menuKey, createMenuItem('Groups'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(
        contributions.map((moduleContribution) => moduleContribution.contribution.title)
      ).toEqual(['Users', 'Roles', 'Groups'])
    })

    it('keeps the order in which modules contributed, not the order of their dependencies', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry
        .createModuleExtensionPoints(billingModule)
        .contribute(menuKey, createMenuItem('Invoices'))
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      shell.contribute(menuKey, createMenuItem('Home'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions.map((moduleContribution) => moduleContribution.moduleId)).toEqual([
        'billing',
        'users',
        'shell'
      ])
    })

    it('keeps the order in which contributions were added when modules contribute in turns', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      const users = registry.createModuleExtensionPoints(usersModule)
      const billing = registry.createModuleExtensionPoints(billingModule)
      shell.declare(menuKey)
      billing.contribute(menuKey, createMenuItem('Invoices'))
      users.contribute(menuKey, createMenuItem('Users'))
      billing.contribute(menuKey, createMenuItem('Payments'))
      users.contribute(menuKey, createMenuItem('Roles'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([
        { moduleId: 'billing', contribution: createMenuItem('Invoices') },
        { moduleId: 'users', contribution: createMenuItem('Users') },
        { moduleId: 'billing', contribution: createMenuItem('Payments') },
        { moduleId: 'users', contribution: createMenuItem('Roles') }
      ])
    })
  })

  describe('scoped access of a module', () => {
    it('lets a module that is not known to the registry declare, contribute and read', () => {
      const { stateHolder, registry } = createTestRegistry()
      const filtersKey = createExtensionPointKey<IMenuItem>('search.filters')
      const search = registry.createModuleExtensionPoints({ id: 'search', dependsOn: [] })
      search.declare(filtersKey)
      search.contribute(filtersKey, createMenuItem('Date'))
      stateHolder.transitionTo('starting')

      const contributions = search.read(filtersKey)

      expect(contributions).toEqual([{ moduleId: 'search', contribution: createMenuItem('Date') }])
    })

    it('allows contributing by the dependsOn given for the acting module', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry
        .createModuleExtensionPoints({ id: 'audit', dependsOn: ['shell'] })
        .contribute(menuKey, createMenuItem('Audit'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'audit', contribution: createMenuItem('Audit') }])
    })

    it('denies contributing by the dependsOn given for the acting module with EXTENSION_POINT_ACCESS_DENIED', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      const users = registry.createModuleExtensionPoints({ id: 'users', dependsOn: [] })

      const error = captureError(() => users.contribute(menuKey, createMenuItem('Users')))

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('users')
    })

    it('allows reading by the dependsOn given for the acting module', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')
      const audit = registry.createModuleExtensionPoints({ id: 'audit', dependsOn: ['shell'] })

      const contributions = audit.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })

    it('denies reading by the dependsOn given for the acting module with EXTENSION_POINT_ACCESS_DENIED', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      stateHolder.transitionTo('starting')
      const users = registry.createModuleExtensionPoints({ id: 'users', dependsOn: [] })

      const error = captureError(() => users.read(menuKey))

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('users')
    })

    it('puts the id of the acting module of the scoped access on its contributions', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      const users = registry.createModuleExtensionPoints(usersModule)
      const billing = registry.createModuleExtensionPoints(billingModule)
      shell.declare(menuKey)
      users.contribute(menuKey, createMenuItem('Users'))
      billing.contribute(menuKey, createMenuItem('Invoices'))
      users.contribute(menuKey, createMenuItem('Roles'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions.map((moduleContribution) => moduleContribution.moduleId)).toEqual([
        'users',
        'billing',
        'users'
      ])
    })

    it('keeps the dependencies of the scoped access from changes to the passed module', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      const dependsOn: string[] = []
      const users = registry.createModuleExtensionPoints({ id: 'users', dependsOn })

      dependsOn.push('shell')
      const error = captureError(() => users.contribute(menuKey, createMenuItem('Users')))

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('users')
    })

    it('keeps the module id of the scoped access from changes to the passed module', () => {
      const { registry } = createTestRegistry()
      const module = { id: 'billing', dependsOn: [] }
      const billing = registry.createModuleExtensionPoints(module)

      module.id = 'shell'
      const error = captureError(() =>
        billing.declare(createExtensionPointKey<IMenuItem>('shell.menu'))
      )

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('billing')
    })

    it('keeps the module id on contributions from changes to the passed module', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      const module = { id: 'users', dependsOn: ['shell'] }
      const users = registry.createModuleExtensionPoints(module)
      module.id = 'audit'
      users.contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })
  })

  describe('rejections', () => {
    it('rejects declaring a key of another module with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const users = registry.createModuleExtensionPoints(usersModule)

      const error = captureError(() => users.declare(menuKey))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('users')
    })

    it('rejects declaring a key of an unrelated module with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const audit = registry.createModuleExtensionPoints(auditModule)

      const error = captureError(() => audit.declare(menuKey))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('audit')
    })

    it('rejects declaring the same extension point twice with DUPLICATE_EXTENSION_POINT', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)

      const error = captureError(() => shell.declare(menuKey))

      expectKernelError(error, 'DUPLICATE_EXTENSION_POINT')
      expect(error.moduleId).toBe('shell')
    })

    it('rejects declaring a second key with the same id with DUPLICATE_EXTENSION_POINT', () => {
      const { registry } = createTestRegistry()
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(createExtensionPointKey<IMenuItem>('shell.menu'))

      const error = captureError(() => shell.declare(createExtensionPointKey<string>('shell.menu')))

      expectKernelError(error, 'DUPLICATE_EXTENSION_POINT')
      expect(error.moduleId).toBe('shell')
    })

    it('rejects contributing from an unrelated module with EXTENSION_POINT_ACCESS_DENIED', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      const audit = registry.createModuleExtensionPoints(auditModule)

      const error = captureError(() => audit.contribute(menuKey, createMenuItem('Audit')))

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('audit')
    })

    it('rejects contributing through a transitive dependency with EXTENSION_POINT_ACCESS_DENIED', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      const reports = registry.createModuleExtensionPoints(reportsModule)

      const error = captureError(() => reports.contribute(menuKey, createMenuItem('Reports')))

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('reports')
    })

    it('does not add a rejected contribution to the list', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      captureError(() =>
        registry
          .createModuleExtensionPoints(auditModule)
          .contribute(menuKey, createMenuItem('Audit'))
      )
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([])
    })

    it('rejects contributing to an undeclared extension point with EXTENSION_POINT_NOT_FOUND', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const users = registry.createModuleExtensionPoints(usersModule)

      const error = captureError(() => users.contribute(menuKey, createMenuItem('Users')))

      expectKernelError(error, 'EXTENSION_POINT_NOT_FOUND')
      expect(error.moduleId).toBe('users')
    })

    it('rejects contributing to an undeclared extension point of the module itself with EXTENSION_POINT_NOT_FOUND', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)

      const error = captureError(() => shell.contribute(menuKey, createMenuItem('Home')))

      expectKernelError(error, 'EXTENSION_POINT_NOT_FOUND')
      expect(error.moduleId).toBe('shell')
    })

    it('rejects reading an undeclared extension point with EXTENSION_POINT_NOT_FOUND', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      stateHolder.transitionTo('starting')

      const error = captureError(() => shell.read(menuKey))

      expectKernelError(error, 'EXTENSION_POINT_NOT_FOUND')
      expect(error.moduleId).toBe('shell')
    })

    it('rejects reading from an unrelated module with EXTENSION_POINT_ACCESS_DENIED', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      stateHolder.transitionTo('starting')
      const audit = registry.createModuleExtensionPoints(auditModule)

      const error = captureError(() => audit.read(menuKey))

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('audit')
    })

    it('rejects reading through a transitive dependency with EXTENSION_POINT_ACCESS_DENIED', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      stateHolder.transitionTo('starting')
      const reports = registry.createModuleExtensionPoints(reportsModule)

      const error = captureError(() => reports.read(menuKey))

      expectKernelError(error, 'EXTENSION_POINT_ACCESS_DENIED')
      expect(error.moduleId).toBe('reports')
    })
  })

  describe('states', () => {
    it.each(['created', ...statesAfterRegistering] as const)(
      'rejects declaring in the %s state with INVALID_STATE',
      (target) => {
        const stateHolder = createKernelStateHolder()
        const registry = createExtensionPointRegistry({ stateHolder })
        moveStateHolderTo(stateHolder, target)
        const shell = registry.createModuleExtensionPoints(shellModule)

        const error = captureError(() =>
          shell.declare(createExtensionPointKey<IMenuItem>('shell.menu'))
        )

        expectKernelError(error, 'INVALID_STATE')
      }
    )

    it('rejects declaring in the failed state with INVALID_STATE', () => {
      const { stateHolder, registry } = createTestRegistry()
      stateHolder.transitionTo('failed')
      const shell = registry.createModuleExtensionPoints(shellModule)

      const error = captureError(() =>
        shell.declare(createExtensionPointKey<IMenuItem>('shell.menu'))
      )

      expectKernelError(error, 'INVALID_STATE')
    })

    it.each(statesAfterRegistering)(
      'rejects contributing in the %s state with INVALID_STATE',
      (target) => {
        const { stateHolder, registry } = createTestRegistry()
        const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
        registry.createModuleExtensionPoints(shellModule).declare(menuKey)
        moveStateHolderFromRegisteringTo(stateHolder, target)
        const users = registry.createModuleExtensionPoints(usersModule)

        const error = captureError(() => users.contribute(menuKey, createMenuItem('Users')))

        expectKernelError(error, 'INVALID_STATE')
      }
    )

    it('rejects contributing in the failed state with INVALID_STATE', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      stateHolder.transitionTo('failed')
      const users = registry.createModuleExtensionPoints(usersModule)

      const error = captureError(() => users.contribute(menuKey, createMenuItem('Users')))

      expectKernelError(error, 'INVALID_STATE')
    })

    it('keeps the contribution list unchanged after a contribution rejected after registering', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      const users = registry.createModuleExtensionPoints(usersModule)
      shell.declare(menuKey)
      users.contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')
      captureError(() => users.contribute(menuKey, createMenuItem('Roles')))

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })

    it('rejects reading in the registering state with INVALID_STATE', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))

      const error = captureError(() => shell.read(menuKey))

      expectKernelError(error, 'INVALID_STATE')
    })

    it('rejects reading in the created state with INVALID_STATE', () => {
      const stateHolder = createKernelStateHolder()
      const registry = createExtensionPointRegistry({ stateHolder })
      const shell = registry.createModuleExtensionPoints(shellModule)

      const error = captureError(() => shell.read(createExtensionPointKey<IMenuItem>('shell.menu')))

      expectKernelError(error, 'INVALID_STATE')
    })

    it('rejects reading in the stopped state with INVALID_STATE', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      moveStateHolderFromRegisteringTo(stateHolder, 'stopped')

      const error = captureError(() => shell.read(menuKey))

      expectKernelError(error, 'INVALID_STATE')
    })

    it('rejects reading in the failed state with INVALID_STATE', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      stateHolder.transitionTo('failed')

      const error = captureError(() => shell.read(menuKey))

      expectKernelError(error, 'INVALID_STATE')
    })

    it.each(['starting', 'running', 'stopping'] as const)(
      'reads the contributions in the %s state',
      (target) => {
        const { stateHolder, registry } = createTestRegistry()
        const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
        const shell = registry.createModuleExtensionPoints(shellModule)
        shell.declare(menuKey)
        registry
          .createModuleExtensionPoints(usersModule)
          .contribute(menuKey, createMenuItem('Users'))
        moveStateHolderFromRegisteringTo(stateHolder, target)

        const contributions = shell.read(menuKey)

        expect(contributions).toEqual([
          { moduleId: 'users', contribution: createMenuItem('Users') }
        ])
      }
    )

    it('returns a frozen list', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(Object.isFrozen(contributions)).toBe(true)
    })

    it('returns frozen contribution records with the source module id', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions.every((moduleContribution) => Object.isFrozen(moduleContribution))).toBe(
        true
      )
    })

    it('returns a frozen empty list for an extension point without contributions', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(Object.isFrozen(contributions)).toBe(true)
    })

    it('keeps the contributions read later unchanged after an attempt to change a returned list', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')
      const returnedList: unknown = shell.read(menuKey)
      captureError(() =>
        Reflect.apply(Array.prototype.push, returnedList, [createMenuItem('Roles')])
      )

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })
  })

  describe('kernel extension points', () => {
    it('lets the host declare a kernel extension point', () => {
      const { stateHolder, registry } = createTestRegistry()
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      registry.declareKernelExtensionPoint(settingsKey)
      registry
        .createModuleExtensionPoints(usersModule)
        .contribute(settingsKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')

      const contributions = registry.createModuleExtensionPoints(usersModule).read(settingsKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })

    it('lets any module contribute to a kernel extension point', () => {
      const { stateHolder, registry } = createTestRegistry()
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      registry.declareKernelExtensionPoint(settingsKey)
      registry
        .createModuleExtensionPoints(auditModule)
        .contribute(settingsKey, createMenuItem('Audit'))
      registry
        .createModuleExtensionPoints(reportsModule)
        .contribute(settingsKey, createMenuItem('Reports'))
      registry
        .createModuleExtensionPoints(shellModule)
        .contribute(settingsKey, createMenuItem('Shell'))
      stateHolder.transitionTo('starting')

      const contributions = registry.createModuleExtensionPoints(shellModule).read(settingsKey)

      expect(contributions).toEqual([
        { moduleId: 'audit', contribution: createMenuItem('Audit') },
        { moduleId: 'reports', contribution: createMenuItem('Reports') },
        { moduleId: 'shell', contribution: createMenuItem('Shell') }
      ])
    })

    it('rejects a module declaring a kernel extension point with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createTestRegistry()
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      const shell = registry.createModuleExtensionPoints(shellModule)

      const error = captureError(() => shell.declare(settingsKey))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBe('shell')
    })

    it('rejects the host declaring the same kernel extension point twice with DUPLICATE_EXTENSION_POINT', () => {
      const { registry } = createTestRegistry()
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      registry.declareKernelExtensionPoint(settingsKey)

      const error = captureError(() => registry.declareKernelExtensionPoint(settingsKey))

      expectKernelError(error, 'DUPLICATE_EXTENSION_POINT')
      expect(error.moduleId).toBeUndefined()
    })

    it('rejects contributing to an undeclared kernel extension point with EXTENSION_POINT_NOT_FOUND', () => {
      const { registry } = createTestRegistry()
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      const users = registry.createModuleExtensionPoints(usersModule)

      const error = captureError(() => users.contribute(settingsKey, createMenuItem('Users')))

      expectKernelError(error, 'EXTENSION_POINT_NOT_FOUND')
      expect(error.moduleId).toBe('users')
    })

    it('rejects the host declaring a key of a module with KEY_NAMESPACE_MISMATCH', () => {
      const { registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')

      const error = captureError(() => registry.declareKernelExtensionPoint(menuKey))

      expectKernelError(error, 'KEY_NAMESPACE_MISMATCH')
      expect(error.moduleId).toBeUndefined()
    })

    it('lets the owner declare its key after the host was rejected declaring it', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      captureError(() => registry.declareKernelExtensionPoint(menuKey))
      const shell = registry.createModuleExtensionPoints(shellModule)
      shell.declare(menuKey)
      shell.contribute(menuKey, createMenuItem('Home'))
      stateHolder.transitionTo('starting')

      const contributions = shell.read(menuKey)

      expect(contributions).toEqual([{ moduleId: 'shell', contribution: createMenuItem('Home') }])
    })

    it('rejects contributing to a kernel extension point after registering with INVALID_STATE', () => {
      const { stateHolder, registry } = createTestRegistry()
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      registry.declareKernelExtensionPoint(settingsKey)
      stateHolder.transitionTo('starting')
      const users = registry.createModuleExtensionPoints(usersModule)

      const error = captureError(() => users.contribute(settingsKey, createMenuItem('Users')))

      expectKernelError(error, 'INVALID_STATE')
    })
  })

  describe('host reads', () => {
    it('gives the host every contribution with the source module id in the order it was added, without a dependency on the owner', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      const users = registry.createModuleExtensionPoints(usersModule)
      const billing = registry.createModuleExtensionPoints(billingModule)
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      billing.contribute(menuKey, createMenuItem('Invoices'))
      users.contribute(menuKey, createMenuItem('Users'))
      billing.contribute(menuKey, createMenuItem('Payments'))
      stateHolder.transitionTo('starting')

      const contributions = registry.readContributions(menuKey)

      expect(contributions).toEqual([
        { moduleId: 'billing', contribution: createMenuItem('Invoices') },
        { moduleId: 'users', contribution: createMenuItem('Users') },
        { moduleId: 'billing', contribution: createMenuItem('Payments') }
      ])
    })

    it('gives the host a frozen list', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')

      const contributions = registry.readContributions(menuKey)

      expect(Object.isFrozen(contributions)).toBe(true)
    })

    it('keeps the contributions the host reads later unchanged after an attempt to change a returned list', () => {
      const { stateHolder, registry } = createTestRegistry()
      const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
      registry.createModuleExtensionPoints(shellModule).declare(menuKey)
      registry.createModuleExtensionPoints(usersModule).contribute(menuKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')
      const returnedList: unknown = registry.readContributions(menuKey)
      captureError(() =>
        Reflect.apply(Array.prototype.push, returnedList, [createMenuItem('Roles')])
      )

      const contributions = registry.readContributions(menuKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })

    it('rejects the host reading an undeclared extension point with EXTENSION_POINT_NOT_FOUND carrying no module id', () => {
      const { stateHolder, registry } = createTestRegistry()
      stateHolder.transitionTo('starting')

      const error = captureError(() =>
        registry.readContributions(createExtensionPointKey<IMenuItem>('shell.menu'))
      )

      expectKernelError(error, 'EXTENSION_POINT_NOT_FOUND')
      expect(error.moduleId).toBeUndefined()
    })

    it.each(['starting', 'running', 'stopping'] as const)(
      'gives the host the contributions in the %s state',
      (target) => {
        const { stateHolder, registry } = createTestRegistry()
        const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
        registry.createModuleExtensionPoints(shellModule).declare(menuKey)
        registry
          .createModuleExtensionPoints(usersModule)
          .contribute(menuKey, createMenuItem('Users'))

        moveStateHolderFromRegisteringTo(stateHolder, target)
        const contributions = registry.readContributions(menuKey)

        expect(contributions).toEqual([
          { moduleId: 'users', contribution: createMenuItem('Users') }
        ])
      }
    )

    it.each(['created', 'registering', 'stopped', 'failed'] as const)(
      'rejects the host reading in the %s state with INVALID_STATE',
      (target) => {
        const stateHolder = createKernelStateHolder()
        const registry = createExtensionPointRegistry({ stateHolder })
        const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
        registry.declareKernelExtensionPoint(settingsKey)

        moveStateHolderTo(stateHolder, target)
        const error = captureError(() => registry.readContributions(settingsKey))

        expectKernelError(error, 'INVALID_STATE')
        expect(error.moduleId).toBeUndefined()
      }
    )
  })

  describe('host state', () => {
    it('lets the host declare a kernel extension point in the created state', () => {
      const stateHolder = createKernelStateHolder()
      const registry = createExtensionPointRegistry({ stateHolder })
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      registry.declareKernelExtensionPoint(settingsKey)
      stateHolder.transitionTo('registering')
      registry
        .createModuleExtensionPoints(usersModule)
        .contribute(settingsKey, createMenuItem('Users'))
      stateHolder.transitionTo('starting')

      const contributions = registry.createModuleExtensionPoints(usersModule).read(settingsKey)

      expect(contributions).toEqual([{ moduleId: 'users', contribution: createMenuItem('Users') }])
    })

    it.each(statesAfterRegistering)(
      'rejects the host declaring a kernel extension point in the %s state with INVALID_STATE',
      (target) => {
        const { stateHolder, registry } = createTestRegistry()
        moveStateHolderFromRegisteringTo(stateHolder, target)

        const error = captureError(() =>
          registry.declareKernelExtensionPoint(
            createExtensionPointKey<IMenuItem>('kernel.settings')
          )
        )

        expectKernelError(error, 'INVALID_STATE')
      }
    )

    it('rejects the host declaring a kernel extension point in the failed state with INVALID_STATE', () => {
      const { stateHolder, registry } = createTestRegistry()
      stateHolder.transitionTo('failed')

      const error = captureError(() =>
        registry.declareKernelExtensionPoint(createExtensionPointKey<IMenuItem>('kernel.settings'))
      )

      expectKernelError(error, 'INVALID_STATE')
    })

    it('does not declare a kernel extension point the host was rejected declaring after registering', () => {
      const { stateHolder, registry } = createTestRegistry()
      const settingsKey = createExtensionPointKey<IMenuItem>('kernel.settings')
      stateHolder.transitionTo('starting')
      captureError(() => registry.declareKernelExtensionPoint(settingsKey))
      const users = registry.createModuleExtensionPoints(usersModule)

      const error = captureError(() => users.read(settingsKey))

      expectKernelError(error, 'EXTENSION_POINT_NOT_FOUND')
      expect(error.moduleId).toBe('users')
    })
  })
})
