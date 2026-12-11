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

function assertDependencyId(moduleId: string, dependencyId: string): void {
  try {
    assertModuleId(dependencyId)
  } catch {
    throw new KernelError('INVALID_ID', {
      message: `Module "${moduleId}" has an invalid dependency id "${dependencyId}"`,
      moduleId
    })
  }
}

function assertDependencies(moduleId: string, dependsOn: readonly string[]): void {
  const seenDependencyIds = new Set<string>()
  for (const dependencyId of dependsOn) {
    assertDependencyId(moduleId, dependencyId)
  }
  for (const dependencyId of dependsOn) {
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

export function assertManifest(manifest: IModuleManifest): void {
  assertModuleId(manifest.id)
  assertDependencies(manifest.id, manifest.dependsOn)
  if (manifest.version === '') {
    throw new KernelError('INVALID_MANIFEST', {
      message: `Module "${manifest.id}" has an empty version`,
      moduleId: manifest.id
    })
  }
}

export function defineModule<GContext = IModuleContext>(
  definition: IModuleDefinition<GContext>
): IModuleDefinition<GContext> {
  assertManifest(definition)
  return Object.freeze({
    id: definition.id,
    version: definition.version,
    dependsOn: Object.freeze([...definition.dependsOn]),
    register: definition.register,
    ...(definition.start === undefined ? {} : { start: definition.start }),
    ...(definition.stop === undefined ? {} : { stop: definition.stop })
  })
}
