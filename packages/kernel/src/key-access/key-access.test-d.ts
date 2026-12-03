import { describe, expectTypeOf, it } from 'vitest'

import { createEventKey, createExtensionPointKey, createServiceKey } from '../keys/keys.js'

import type { IActingModule } from './key-access.js'
import {
  assertHostKeyOwnership,
  assertKeyAccess,
  assertKeyOwnership,
  freezeActingModule
} from './key-access.js'

interface IUsersService {
  readonly findName: (userId: string) => string
}

interface IMenuItem {
  readonly title: string
}

interface IInvoicePaid {
  readonly invoiceId: string
}

interface ITestModule {
  readonly id: string
  readonly version: string
  readonly dependsOn: readonly string[]
}

const module: IActingModule = { id: 'billing', dependsOn: ['users'] }

describe('freezeActingModule types', () => {
  it('returns an acting module', () => {
    expectTypeOf(freezeActingModule).returns.toEqualTypeOf<IActingModule>()
  })

  it('accepts a module shape with fields beyond id and dependsOn', () => {
    const testModule: ITestModule = { id: 'billing', version: '1.0.0', dependsOn: ['users'] }

    expectTypeOf(freezeActingModule).toBeCallableWith(testModule)
  })

  it('does not accept a module without dependsOn', () => {
    // @ts-expect-error
    freezeActingModule({ id: 'billing' })
  })

  it('does not accept a module without an id', () => {
    // @ts-expect-error
    freezeActingModule({ dependsOn: [] })
  })
})

describe('assertKeyOwnership types', () => {
  it('accepts typed keys of every kind and value type', () => {
    expectTypeOf(assertKeyOwnership).toBeCallableWith(
      module,
      createServiceKey<IUsersService>('billing.users')
    )
    expectTypeOf(assertKeyOwnership).toBeCallableWith(
      module,
      createExtensionPointKey<IMenuItem>('billing.menu')
    )
    expectTypeOf(assertKeyOwnership).toBeCallableWith(
      module,
      createEventKey<IInvoicePaid>('billing.invoice.paid')
    )
  })

  it('accepts a module shape with fields beyond id and dependsOn', () => {
    const testModule: ITestModule = { id: 'billing', version: '1.0.0', dependsOn: [] }

    expectTypeOf(assertKeyOwnership).toBeCallableWith(
      testModule,
      createServiceKey<IUsersService>('billing.users')
    )
  })

  it('does not accept a module without dependsOn', () => {
    // @ts-expect-error
    assertKeyOwnership({ id: 'billing' }, createServiceKey<IUsersService>('billing.users'))
  })

  it('does not accept a module without an id', () => {
    // @ts-expect-error
    assertKeyOwnership({ dependsOn: [] }, createServiceKey<IUsersService>('billing.users'))
  })
})

describe('assertHostKeyOwnership types', () => {
  it('accepts typed keys of every kind and value type', () => {
    expectTypeOf(assertHostKeyOwnership).toBeCallableWith(
      createServiceKey<IUsersService>('kernel.users')
    )
    expectTypeOf(assertHostKeyOwnership).toBeCallableWith(
      createExtensionPointKey<IMenuItem>('kernel.menu')
    )
    expectTypeOf(assertHostKeyOwnership).toBeCallableWith(
      createEventKey<IInvoicePaid>('kernel.invoice.paid')
    )
  })

  it('returns nothing', () => {
    expectTypeOf(assertHostKeyOwnership).returns.toEqualTypeOf<void>()
  })

  it('does not accept an acting module', () => {
    // @ts-expect-error
    assertHostKeyOwnership(module, createServiceKey<IUsersService>('kernel.users'))
  })
})

describe('assertKeyAccess types', () => {
  it('accepts typed keys of every kind and value type', () => {
    expectTypeOf(assertKeyAccess).toBeCallableWith(
      module,
      createServiceKey<IUsersService>('users.repository')
    )
    expectTypeOf(assertKeyAccess).toBeCallableWith(
      module,
      createExtensionPointKey<IMenuItem>('users.menu')
    )
    expectTypeOf(assertKeyAccess).toBeCallableWith(
      module,
      createEventKey<IInvoicePaid>('users.invoice.paid')
    )
  })

  it('accepts a module shape with fields beyond id and dependsOn', () => {
    const testModule: ITestModule = { id: 'billing', version: '1.0.0', dependsOn: ['users'] }

    expectTypeOf(assertKeyAccess).toBeCallableWith(
      testModule,
      createServiceKey<IUsersService>('users.repository')
    )
  })

  it('does not accept a module without dependsOn', () => {
    // @ts-expect-error
    assertKeyAccess({ id: 'billing' }, createServiceKey<IUsersService>('users.repository'))
  })

  it('does not accept a module without an id', () => {
    // @ts-expect-error
    assertKeyAccess({ dependsOn: [] }, createServiceKey<IUsersService>('users.repository'))
  })
})
