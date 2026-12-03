import { KernelError } from '../errors/errors.js'
import type { IKernelStateHolder } from '../kernel-state/kernel-state.js'
import type { IActingModule } from '../key-access/key-access.js'
import {
  assertHostKeyOwnership,
  assertKeyAccess,
  assertKeyOwnership,
  freezeActingModule
} from '../key-access/key-access.js'
import type { IExtensionPointKey, IKey } from '../keys/keys.js'

export interface IModuleContribution<GContribution> {
  readonly moduleId: string
  readonly contribution: GContribution
}

export interface IModuleExtensionPoints {
  readonly declare: <GContribution>(key: IExtensionPointKey<GContribution>) => void
  readonly contribute: <GContribution>(
    key: IExtensionPointKey<GContribution>,
    contribution: NoInfer<GContribution>
  ) => void
  readonly read: <GContribution>(
    key: IExtensionPointKey<GContribution>
  ) => readonly IModuleContribution<GContribution>[]
}

export interface IExtensionPointRegistryOptions {
  readonly stateHolder: IKernelStateHolder
}

export interface IExtensionPointRegistry {
  readonly declareKernelExtensionPoint: <GContribution>(
    key: IExtensionPointKey<GContribution>
  ) => void
  readonly readContributions: <GContribution>(
    key: IExtensionPointKey<GContribution>
  ) => readonly IModuleContribution<GContribution>[]
  readonly createModuleExtensionPoints: (module: IActingModule) => IModuleExtensionPoints
}

export function createExtensionPointRegistry(
  options: IExtensionPointRegistryOptions
): IExtensionPointRegistry {
  const { stateHolder } = options
  const contributionsByKeyId = new Map<string, IModuleContribution<unknown>[]>()

  function declareExtensionPoint(key: IKey, moduleId?: string): void {
    if (contributionsByKeyId.has(key.id)) {
      throw new KernelError('DUPLICATE_EXTENSION_POINT', {
        message: `The extension point "${key.id}" is already declared`,
        ...(moduleId === undefined ? {} : { moduleId })
      })
    }
    contributionsByKeyId.set(key.id, [])
  }

  function readStoredContributions<GContribution>(
    key: IExtensionPointKey<GContribution>,
    moduleId: string | undefined
  ): readonly IModuleContribution<GContribution>[] {
    const contributions = Object.freeze([...getContributions(key, moduleId)])
    return contributions as readonly IModuleContribution<GContribution>[]
  }

  function getContributions(key: IKey, moduleId?: string): IModuleContribution<unknown>[] {
    const contributions = contributionsByKeyId.get(key.id)
    if (contributions === undefined) {
      throw new KernelError('EXTENSION_POINT_NOT_FOUND', {
        message: `The extension point "${key.id}" is not declared`,
        ...(moduleId === undefined ? {} : { moduleId })
      })
    }
    return contributions
  }

  return Object.freeze({
    declareKernelExtensionPoint: <GContribution>(key: IExtensionPointKey<GContribution>): void => {
      stateHolder.assertActionAllowed('declare-kernel-extension-point')
      assertHostKeyOwnership(key)
      declareExtensionPoint(key)
    },
    readContributions: <GContribution>(
      key: IExtensionPointKey<GContribution>
    ): readonly IModuleContribution<GContribution>[] => {
      stateHolder.assertActionAllowed('read-contributions')
      return readStoredContributions(key, undefined)
    },
    createModuleExtensionPoints: (module: IActingModule): IModuleExtensionPoints => {
      const actingModule = freezeActingModule(module)

      return Object.freeze({
        declare: <GContribution>(key: IExtensionPointKey<GContribution>): void => {
          stateHolder.assertActionAllowed('declare-extension-point')
          assertKeyOwnership(actingModule, key)
          declareExtensionPoint(key, actingModule.id)
        },
        contribute: <GContribution>(
          key: IExtensionPointKey<GContribution>,
          contribution: NoInfer<GContribution>
        ): void => {
          stateHolder.assertActionAllowed('contribute-to-extension-point')
          assertKeyAccess(actingModule, key)
          getContributions(key, actingModule.id).push(
            Object.freeze({ moduleId: actingModule.id, contribution })
          )
        },
        read: <GContribution>(
          key: IExtensionPointKey<GContribution>
        ): readonly IModuleContribution<GContribution>[] => {
          stateHolder.assertActionAllowed('read-contributions')
          assertKeyAccess(actingModule, key)
          return readStoredContributions(key, actingModule.id)
        }
      })
    }
  })
}
