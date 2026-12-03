import type { IKernelStateHolder } from '../kernel-state/kernel-state.js'
import type { IActingModule } from '../key-access/key-access.js'
import {
  assertHostKeyOwnership,
  assertKeyAccess,
  assertKeyOwnership,
  freezeActingModule
} from '../key-access/key-access.js'
import type { IEventKey } from '../keys/keys.js'
import type { ILogger } from '../logger/logger.js'
import { createModuleLogger } from '../module-logger/module-logger.js'

export type TEventHandler<GPayload> = (payload: GPayload) => void | Promise<void>

export interface IModuleEventBus {
  readonly subscribe: <GPayload>(
    key: IEventKey<GPayload>,
    handler: TEventHandler<NoInfer<GPayload>>
  ) => () => void
  readonly publish: <GPayload>(
    key: IEventKey<GPayload>,
    payload: NoInfer<GPayload>
  ) => Promise<void>
}

export interface IEventBus {
  readonly createModuleEventBus: (module: IActingModule) => IModuleEventBus
  readonly publishKernelEvent: <GPayload>(
    key: IEventKey<GPayload>,
    payload: NoInfer<GPayload>
  ) => Promise<void>
  readonly unsubscribeModuleHandlers: (moduleId: string) => void
}

export interface IEventBusOptions {
  readonly stateHolder: IKernelStateHolder
  readonly logger: ILogger
}

interface ISubscription<GPayload> {
  readonly moduleId: string
  readonly handler: TEventHandler<GPayload>
}

export function createEventBus(options: IEventBusOptions): IEventBus {
  const { stateHolder, logger } = options
  const subscriptionsByKeyId = new Map<string, readonly ISubscription<never>[]>()

  function listSubscriptions(keyId: string): readonly ISubscription<never>[] {
    return subscriptionsByKeyId.get(keyId) ?? []
  }

  function removeSubscriptions(
    keyId: string,
    isRemoved: (subscription: ISubscription<never>) => boolean
  ): void {
    subscriptionsByKeyId.set(
      keyId,
      listSubscriptions(keyId).filter((subscription) => !isRemoved(subscription))
    )
  }

  async function deliverEvent<GPayload>(
    key: IEventKey<GPayload>,
    payload: GPayload
  ): Promise<void> {
    const subscriptions = listSubscriptions(key.id) as readonly ISubscription<GPayload>[]
    await Promise.all(
      subscriptions.map(async ({ moduleId, handler }) => {
        try {
          await handler(payload)
        } catch (cause) {
          createModuleLogger(logger, moduleId).error('An event handler failed', {
            keyId: key.id,
            cause
          })
        }
      })
    )
  }

  function subscribe<GPayload>(
    module: IActingModule,
    key: IEventKey<GPayload>,
    handler: TEventHandler<GPayload>
  ): () => void {
    stateHolder.assertActionAllowed('subscribe-to-event')
    assertKeyAccess(module, key)
    const subscription: ISubscription<GPayload> = { moduleId: module.id, handler }
    subscriptionsByKeyId.set(key.id, [...listSubscriptions(key.id), subscription])
    return () => {
      removeSubscriptions(key.id, (candidate) => candidate === subscription)
    }
  }

  async function publish<GPayload>(
    module: IActingModule,
    key: IEventKey<GPayload>,
    payload: GPayload
  ): Promise<void> {
    stateHolder.assertActionAllowed('publish-event')
    assertKeyOwnership(module, key)
    await deliverEvent(key, payload)
  }

  async function publishKernelEvent<GPayload>(
    key: IEventKey<GPayload>,
    payload: GPayload
  ): Promise<void> {
    stateHolder.assertActionAllowed('publish-event')
    assertHostKeyOwnership(key)
    await deliverEvent(key, payload)
  }

  return Object.freeze({
    createModuleEventBus: (module: IActingModule): IModuleEventBus => {
      const actingModule = freezeActingModule(module)

      return Object.freeze({
        subscribe: <GPayload>(
          key: IEventKey<GPayload>,
          handler: TEventHandler<NoInfer<GPayload>>
        ) => subscribe(actingModule, key, handler),
        publish: <GPayload>(key: IEventKey<GPayload>, payload: NoInfer<GPayload>) =>
          publish(actingModule, key, payload)
      })
    },
    publishKernelEvent,
    unsubscribeModuleHandlers: (moduleId: string): void => {
      for (const keyId of subscriptionsByKeyId.keys()) {
        removeSubscriptions(keyId, (subscription) => subscription.moduleId === moduleId)
      }
    }
  })
}
