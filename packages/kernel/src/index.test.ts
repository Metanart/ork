import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import * as kernel from './index.js'

const approvedValueExports: readonly string[] = [
  'KernelError',
  'createConsoleLogger',
  'createEventKey',
  'createExtensionPointKey',
  'createKernel',
  'createServiceKey',
  'defineModule',
  'isKernelError'
]

const approvedTypeExports: readonly string[] = [
  'IEnvironmentKernelOptions',
  'IEventKey',
  'IExtensionPointKey',
  'IKernel',
  'IKernelErrorDetailsByCode',
  'IKernelOptions',
  'IKey',
  'ILogger',
  'IMissingDependency',
  'IModuleContext',
  'IModuleContribution',
  'IModuleDefinition',
  'IModuleEventBus',
  'IModuleExtensionPoints',
  'IModuleManifest',
  'IModuleServices',
  'IServiceKey',
  'IStopFailure',
  'TContextExtension',
  'TEventHandler',
  'TKernelErrorCode',
  'TKernelErrorDetails',
  'TKernelErrorOptions',
  'TKernelState',
  'TKeyKind',
  'TLogFields',
  'TModuleHook',
  'TModuleSource'
]

const exportStatementPattern = /^export\s+(type\s+)?\{([^}]*)\}\s+from\s+'[^']+'$/gm
const exportKeywordPattern = /^export\b/gm
const exportSpecifierPattern = /^(type\s+)?(\w+)(?:\s+as\s+(\w+))?$/

function readEntryPointSource(): string {
  return readFileSync(new URL('./index.ts', import.meta.url), 'utf8')
}

function listTypeExports(source: string): readonly string[] {
  const statements = [...source.matchAll(exportStatementPattern)]
  const exportKeywordCount = [...source.matchAll(exportKeywordPattern)].length
  if (statements.length !== exportKeywordCount) {
    throw new Error('The entry point has an export the export list check cannot read')
  }
  return statements.flatMap(([, typeStatementModifier, specifierList = '']) =>
    specifierList
      .split(',')
      .map((specifier) => specifier.trim())
      .filter((specifier) => specifier !== '')
      .flatMap((specifier) => {
        const match = exportSpecifierPattern.exec(specifier)
        if (match === null) {
          throw new Error(
            `The entry point has an export specifier "${specifier}" the check cannot read`
          )
        }
        const [, typeSpecifierModifier, localName, exportedName] = match
        const isTypeExport =
          typeStatementModifier !== undefined || typeSpecifierModifier !== undefined
        return isTypeExport ? [exportedName ?? localName ?? ''] : []
      })
  )
}

describe('@metanart/kernel export list', () => {
  it('exports exactly the approved values', () => {
    const valueExports = Object.keys(kernel)

    expect([...valueExports].sort()).toEqual([...approvedValueExports].sort())
  })

  it('exports exactly the approved types', () => {
    const typeExports = listTypeExports(readEntryPointSource())

    expect([...typeExports].sort()).toEqual([...approvedTypeExports].sort())
  })
})

describe('@metanart/kernel entry point', () => {
  it('loads as an ES module', () => {
    expect(kernel).toBeTypeOf('object')
  })

  it('exports the service key factory', () => {
    const key = kernel.createServiceKey<unknown>('users.repository')

    expect(key.kind).toBe('service')
  })

  it('exports the extension point key factory', () => {
    const key = kernel.createExtensionPointKey<unknown>('shell.menu')

    expect(key.kind).toBe('extension-point')
  })

  it('exports the event key factory', () => {
    const key = kernel.createEventKey<unknown>('billing.invoice-paid')

    expect(key.kind).toBe('event')
  })

  it('exports the module definition function', () => {
    const definition = kernel.defineModule({
      id: 'users',
      version: '1.0.0',
      dependsOn: [],
      register: () => {}
    })

    expect(definition.id).toBe('users')
  })

  it('exports the kernel factory', () => {
    const createdKernel = kernel.createKernel({ modules: [] })

    expect(createdKernel.getState()).toBe('created')
  })

  it('exports the console logger factory', () => {
    const logger = kernel.createConsoleLogger()

    expect(logger.info).toBeTypeOf('function')
  })
})
