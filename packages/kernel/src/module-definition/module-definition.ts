import { KernelError } from '../errors/errors.js'
import type { IModuleContext } from '../module-context/module-context.js'
import { assertModuleId } from '../module-id/module-id.js'
import type { IModuleManifest } from '../module-manifest/module-manifest.js'

export type TModuleHook<GContext> = (context: GContext) => void | Promise<void>

export interface IModuleDefinition<GContext = IModuleContext> extends IModuleManifest {
  readonly register: TModuleHook<GContext>
  readonly start?: TModuleHook<GContext>
  readonly stop?: TModuleHook<GContext>
}

type TUncheckedDefinition = { readonly [GField in keyof IModuleDefinition]?: unknown }

const OPTIONAL_HOOK_NAMES = ['start', 'stop'] as const

function isObject(value: unknown): value is TUncheckedDefinition {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value)
}

function assertDefinitionModuleId(moduleId: unknown): asserts moduleId is string {
  if (typeof moduleId !== 'string') {
    throw new KernelError('INVALID_ID', { message: 'The module id is not a string' })
  }
  assertModuleId(moduleId)
}

function assertDependencyId(
  moduleId: string,
  dependencyId: unknown
): asserts dependencyId is string {
  if (typeof dependencyId !== 'string') {
    throw new KernelError('INVALID_ID', {
      message: `Module "${moduleId}" has a dependency id that is not a string`,
      moduleId
    })
  }
  try {
    assertModuleId(dependencyId)
  } catch {
    throw new KernelError('INVALID_ID', {
      message: `Module "${moduleId}" has an invalid dependency id "${dependencyId}"`,
      moduleId
    })
  }
}

function readDependencyIds(moduleId: string, dependsOn: unknown): readonly string[] {
  if (!isList(dependsOn)) {
    throw new KernelError('INVALID_MANIFEST', {
      message: `The dependsOn of module "${moduleId}" is not a list`,
      moduleId
    })
  }
  return dependsOn.map((dependencyId) => {
    assertDependencyId(moduleId, dependencyId)
    return dependencyId
  })
}

function assertDependencies(moduleId: string, dependsOn: unknown): void {
  const seenDependencyIds = new Set<string>()
  for (const dependencyId of readDependencyIds(moduleId, dependsOn)) {
    if (dependencyId === moduleId) {
      throw new KernelError('INVALID_MANIFEST', {
        message: `Module "${moduleId}" depends on itself`,
        moduleId
      })
    }
    if (seenDependencyIds.has(dependencyId)) {
      throw new KernelError('INVALID_MANIFEST', {
        message: `Module "${moduleId}" lists the dependency "${dependencyId}" more than once`,
        moduleId
      })
    }
    seenDependencyIds.add(dependencyId)
  }
}

function assertVersion(moduleId: string, version: unknown): void {
  if (typeof version !== 'string') {
    throw new KernelError('INVALID_MANIFEST', {
      message: `The version of module "${moduleId}" is not a string`,
      moduleId
    })
  }
  if (version === '') {
    throw new KernelError('INVALID_MANIFEST', {
      message: `Module "${moduleId}" has an empty version`,
      moduleId
    })
  }
}

function assertHooks(moduleId: string, definition: TUncheckedDefinition): void {
  if (typeof definition.register !== 'function') {
    throw new KernelError('INVALID_DEFINITION', {
      message: `The register hook of module "${moduleId}" is not a function`,
      moduleId
    })
  }
  for (const hookName of OPTIONAL_HOOK_NAMES) {
    const hook = definition[hookName]
    if (hook !== undefined && typeof hook !== 'function') {
      throw new KernelError('INVALID_DEFINITION', {
        message: `The ${hookName} hook of module "${moduleId}" is not a function`,
        moduleId
      })
    }
  }
}

export function assertDefinition(definition: unknown, index?: number): void {
  if (!isObject(definition)) {
    throw new KernelError('INVALID_DEFINITION', {
      message:
        index === undefined
          ? 'The module definition is not an object'
          : `The module definition at index ${index} is not an object`
    })
  }
  const moduleId = definition.id
  assertDefinitionModuleId(moduleId)
  assertDependencies(moduleId, definition.dependsOn)
  assertVersion(moduleId, definition.version)
  assertHooks(moduleId, definition)
}

export function defineModule<GContext = IModuleContext>(
  definition: IModuleDefinition<GContext>
): IModuleDefinition<GContext> {
  assertDefinition(definition)
  return Object.freeze({
    id: definition.id,
    version: definition.version,
    dependsOn: Object.freeze([...definition.dependsOn]),
    register: definition.register,
    ...(definition.start === undefined ? {} : { start: definition.start }),
    ...(definition.stop === undefined ? {} : { stop: definition.stop })
  })
}
