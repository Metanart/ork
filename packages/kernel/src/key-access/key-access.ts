import type { TKernelErrorCode } from '../errors/errors.js'
import { KernelError } from '../errors/errors.js'
import type { IKey, TKeyKind } from '../keys/keys.js'
import { getKeyOwnerId } from '../keys/keys.js'
import { KERNEL_ID } from '../module-id/module-id.js'

export interface IActingModule {
  readonly id: string
  readonly dependsOn: readonly string[]
}

const accessDeniedCodesByKeyKind = {
  service: 'SERVICE_ACCESS_DENIED',
  'extension-point': 'EXTENSION_POINT_ACCESS_DENIED',
  event: 'EVENT_ACCESS_DENIED'
} as const satisfies Readonly<Record<TKeyKind, TKernelErrorCode>>

export function freezeActingModule(module: IActingModule): IActingModule {
  return Object.freeze({ id: module.id, dependsOn: Object.freeze([...module.dependsOn]) })
}

export function assertKeyOwnership(module: IActingModule, key: IKey): void {
  const ownerId = getKeyOwnerId(key.id)
  if (ownerId === KERNEL_ID || ownerId !== module.id) {
    throw new KernelError('KEY_NAMESPACE_MISMATCH', {
      message: `Module "${module.id}" does not own the key "${key.id}"`,
      moduleId: module.id
    })
  }
}

export function assertHostKeyOwnership(key: IKey): void {
  if (getKeyOwnerId(key.id) !== KERNEL_ID) {
    throw new KernelError('KEY_NAMESPACE_MISMATCH', {
      message: `The key "${key.id}" is not a kernel key`
    })
  }
}

export function assertKeyAccess(module: IActingModule, key: IKey): void {
  const ownerId = getKeyOwnerId(key.id)
  const isAllowed =
    ownerId === KERNEL_ID || ownerId === module.id || module.dependsOn.includes(ownerId)
  if (!isAllowed) {
    throw new KernelError(accessDeniedCodesByKeyKind[key.kind], {
      message: `Module "${module.id}" has no access to the key "${key.id}"`,
      moduleId: module.id
    })
  }
}
