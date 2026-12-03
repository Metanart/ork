import { describe, expectTypeOf, it } from 'vitest'

import * as kernel from './index.js'

interface IUsersService {
  readonly findName: (userId: string) => string
}

interface IMenuContribution {
  readonly label: string
}

interface IInvoicePaid {
  readonly invoiceId: string
}

interface IServerContext {
  readonly http: { readonly route: (path: string) => void }
}

declare const kernelOptions: kernel.IKernelOptions
declare const environmentKernelOptions: kernel.IEnvironmentKernelOptions<IServerContext>
declare const extensionPoints: kernel.IModuleExtensionPoints
declare const menuKey: kernel.IExtensionPointKey<IMenuContribution>
declare const eventBus: kernel.IModuleEventBus

describe('@metanart/kernel entry point types', () => {
  it('exposes the entry point as an object type', () => {
    expectTypeOf(kernel).toBeObject()
  })

  it('exports the service key type', () => {
    expectTypeOf(kernel.createServiceKey<IUsersService>).returns.toEqualTypeOf<
      kernel.IServiceKey<IUsersService>
    >()
  })

  it('exports the extension point key type', () => {
    expectTypeOf(kernel.createExtensionPointKey<IUsersService>).returns.toEqualTypeOf<
      kernel.IExtensionPointKey<IUsersService>
    >()
  })

  it('exports the event key type', () => {
    expectTypeOf(kernel.createEventKey<IUsersService>).returns.toEqualTypeOf<
      kernel.IEventKey<IUsersService>
    >()
  })

  it('exports the module definition types', () => {
    expectTypeOf(kernel.defineModule<IUsersService>).returns.toEqualTypeOf<
      kernel.IModuleDefinition<IUsersService>
    >()
    expectTypeOf<kernel.IModuleDefinition<IUsersService>>().toExtend<kernel.IModuleManifest>()
    expectTypeOf<kernel.IModuleDefinition<IUsersService>['register']>().toEqualTypeOf<
      kernel.TModuleHook<IUsersService>
    >()
  })

  it('exports the kernel types', () => {
    expectTypeOf(kernel.createKernel).toBeCallableWith(kernelOptions)
    expectTypeOf(kernel.createKernel).returns.toEqualTypeOf<kernel.IKernel>()
    expectTypeOf<kernel.IKernel['getState']>().returns.toEqualTypeOf<kernel.TKernelState>()
    expectTypeOf<
      Extract<kernel.IKernelOptions['modules'], readonly unknown[]>[number]['register']
    >()
      .parameter(0)
      .toEqualTypeOf<kernel.IModuleContext>()
  })

  it('exports the kernel options type of an environment', () => {
    expectTypeOf(kernel.createKernel(environmentKernelOptions)).toEqualTypeOf<kernel.IKernel>()
  })

  it('exports the context extension type', () => {
    expectTypeOf<
      kernel.IEnvironmentKernelOptions<IServerContext>['contextExtension']
    >().toEqualTypeOf<kernel.TContextExtension<IServerContext>>()
  })

  it('exports the module source type', () => {
    expectTypeOf<kernel.IKernelOptions['modules']>().toEqualTypeOf<kernel.TModuleSource>()
  })

  it('exports the type of the services of a module context', () => {
    expectTypeOf<kernel.IModuleContext['services']>().toEqualTypeOf<kernel.IModuleServices>()
  })

  it('exports the type of the extension points of a module context', () => {
    expectTypeOf<
      kernel.IModuleContext['extensionPoints']
    >().toEqualTypeOf<kernel.IModuleExtensionPoints>()
  })

  it('exports the type of the event bus of a module context', () => {
    expectTypeOf<kernel.IModuleContext['eventBus']>().toEqualTypeOf<kernel.IModuleEventBus>()
  })

  it('exports the module contribution type read from an extension point', () => {
    expectTypeOf(extensionPoints.read(menuKey)).toEqualTypeOf<
      readonly kernel.IModuleContribution<IMenuContribution>[]
    >()
  })

  it('exports the type of the handler subscribed to an event', () => {
    expectTypeOf(eventBus.subscribe<IInvoicePaid>)
      .parameter(1)
      .toEqualTypeOf<kernel.TEventHandler<IInvoicePaid>>()
  })

  it('exports the logger interface', () => {
    expectTypeOf(kernel.createConsoleLogger).returns.toEqualTypeOf<kernel.ILogger>()
  })

  it('exports the log fields type', () => {
    expectTypeOf<kernel.ILogger['info']>()
      .parameter(1)
      .toEqualTypeOf<kernel.TLogFields | undefined>()
  })
})
