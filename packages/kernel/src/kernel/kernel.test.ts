import { afterEach, describe, expect, it, vi } from 'vitest'

import type { TJournalHookName } from '../../test/fixtures/call-journal.js'
import { createCallJournal } from '../../test/fixtures/call-journal.js'
import { expectKernelErrorRejection } from '../../test/fixtures/expect-kernel-error.js'
import { KernelError } from '../errors/errors.js'
import type { TKernelState } from '../kernel-state/kernel-state.js'
import { createEventKey, createExtensionPointKey, createServiceKey } from '../keys/keys.js'
import type { TLogLevel } from '../logger/logger.js'
import type { IModuleContext } from '../module-context/module-context.js'
import { defineModule } from '../module-definition/module-definition.js'

import { createKernel } from './kernel.js'

interface IUsersService {
  readonly findName: (userId: string) => string
}

interface IMenuItem {
  readonly title: string
}

interface IDeferred {
  readonly promise: Promise<void>
  readonly resolve: () => void
}

interface IConsoleCall {
  readonly level: TLogLevel
  readonly values: readonly unknown[]
}

const usersServiceKey = createServiceKey<IUsersService>('users.repository')
const menuKey = createExtensionPointKey<IMenuItem>('shell.menu')
const userRemovedKey = createEventKey<string>('users.user-removed')

const baseContextFields: readonly (keyof IModuleContext)[] = [
  'moduleId',
  'manifest',
  'services',
  'extensionPoints',
  'eventBus',
  'logger'
]

function createUsersService(): IUsersService {
  return { findName: (userId) => `user ${userId}` }
}

function createDeferred(): IDeferred {
  let resolve: () => void = () => {}
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

async function flushMicrotasks(): Promise<void> {
  for (let turn = 0; turn < 20; turn += 1) {
    await Promise.resolve()
  }
}

function installFakeConsole(): readonly IConsoleCall[] {
  const calls: IConsoleCall[] = []
  const createRecordingMethod =
    (level: TLogLevel) =>
    (...values: unknown[]): void => {
      calls.push({ level, values })
    }
  vi.stubGlobal('console', {
    debug: createRecordingMethod('debug'),
    info: createRecordingMethod('info'),
    warn: createRecordingMethod('warn'),
    error: createRecordingMethod('error'),
    log: () => {},
    trace: () => {}
  })
  return calls
}

describe('createKernel', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('happy path', () => {
    it('is in the created state when it is created', () => {
      const journal = createCallJournal()

      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })

      expect(kernel.getState()).toBe('created')
    })

    it('calls no hook when it is created', () => {
      const journal = createCallJournal()

      createKernel({ modules: [journal.defineModule({ id: 'users' })] })

      expect(journal.entries).toEqual([])
    })

    it('returns a frozen kernel', () => {
      const journal = createCallJournal()

      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })

      expect(Object.isFrozen(kernel)).toBe(true)
    })

    it('passes every hook the module context of its own module', async () => {
      const journal = createCallJournal()
      const receivedModuleIds: string[] = []
      const recordModuleId =
        (hookName: TJournalHookName) =>
        (context: IModuleContext): void => {
          receivedModuleIds.push(`${hookName} ${context.moduleId}`)
        }
      const createHooks = () => ({
        register: recordModuleId('register'),
        start: recordModuleId('start'),
        stop: recordModuleId('stop')
      })
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'billing', dependsOn: ['users'], ...createHooks() }),
          journal.defineModule({ id: 'users', ...createHooks() })
        ]
      })

      await kernel.start()
      await kernel.stop()

      expect(receivedModuleIds).toEqual([
        'register users',
        'register billing',
        'start users',
        'start billing',
        'stop billing',
        'stop users'
      ])
    })

    it('passes a hook the manifest of its own module in the module context', async () => {
      const journal = createCallJournal()
      const manifests: unknown[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: (context) => {
              manifests.push(context.manifest)
            }
          })
        ]
      })

      await kernel.start()

      expect(manifests).toStrictEqual([{ id: 'billing', version: '1.0.0', dependsOn: ['users'] }])
    })

    it('passes a module context with exactly the base fields', async () => {
      const journal = createCallJournal()
      const fieldLists: string[][] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: (context) => {
              fieldLists.push(Object.keys(context).sort())
            }
          })
        ]
      })

      await kernel.start()

      expect(fieldLists).toEqual([[...baseContextFields].sort()])
    })

    it('calls every register hook in module order before the first start hook, then every start hook in the same order', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'app', dependsOn: ['billing', 'shell'] }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] }),
          journal.defineModule({ id: 'shell' }),
          journal.defineModule({ id: 'users' })
        ]
      })

      await kernel.start()

      expect(journal.entries).toEqual([
        'register shell',
        'register users',
        'register billing',
        'register app',
        'start shell',
        'start users',
        'start billing',
        'start app'
      ])
    })

    it('is in the running state after start', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })

      await kernel.start()

      expect(kernel.getState()).toBe('running')
    })

    it('is in the registering state while register hooks run and in the starting state while start hooks run', async () => {
      const journal = createCallJournal()
      const observedStates: TKernelState[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: () => {
              observedStates.push(kernel.getState())
            },
            start: () => {
              observedStates.push(kernel.getState())
            }
          })
        ]
      })

      await kernel.start()

      expect(observedStates).toEqual(['registering', 'starting'])
    })

    it('starts a module that has no start or stop hook', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          defineModule({ id: 'users', version: '1.0.0', dependsOn: [], register: () => {} }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] })
        ]
      })

      await kernel.start()

      expect(kernel.getState()).toBe('running')
      expect(journal.entries).toEqual(['register billing', 'start billing'])
    })

    it('waits for an asynchronous register hook before calling the next register hook', async () => {
      const journal = createCallJournal()
      const usersRegistered = createDeferred()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users', register: () => usersRegistered.promise }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] })
        ]
      })

      const starting = kernel.start()
      await flushMicrotasks()
      const entriesBeforeRegistered = [...journal.entries]
      usersRegistered.resolve()
      await starting

      expect(entriesBeforeRegistered).toEqual(['register users'])
      expect(journal.entries).toEqual([
        'register users',
        'register billing',
        'start users',
        'start billing'
      ])
    })

    it('waits for the last asynchronous register hook before calling the first start hook', async () => {
      const journal = createCallJournal()
      const billingRegistered = createDeferred()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: () => billingRegistered.promise
          })
        ]
      })

      const starting = kernel.start()
      await flushMicrotasks()
      const entriesBeforeRegistered = [...journal.entries]
      billingRegistered.resolve()
      await starting

      expect(entriesBeforeRegistered).toEqual(['register users', 'register billing'])
    })

    it('waits for an asynchronous start hook before calling the next start hook', async () => {
      const journal = createCallJournal()
      const usersStarted = createDeferred()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users', start: () => usersStarted.promise }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] })
        ]
      })

      const starting = kernel.start()
      await flushMicrotasks()
      const entriesBeforeStarted = [...journal.entries]
      usersStarted.resolve()
      await starting

      expect(entriesBeforeStarted).toEqual(['register users', 'register billing', 'start users'])
      expect(journal.entries).toEqual([
        'register users',
        'register billing',
        'start users',
        'start billing'
      ])
    })

    it('resolves start only after the last asynchronous start hook has finished', async () => {
      const journal = createCallJournal()
      const usersStarted = createDeferred()
      const kernel = createKernel({
        modules: [journal.defineModule({ id: 'users', start: () => usersStarted.promise })]
      })
      let isStarted = false

      const starting = kernel.start().then(() => {
        isStarted = true
      })
      await flushMicrotasks()
      const isStartedBeforeHookFinished = isStarted
      usersStarted.resolve()
      await starting

      expect(isStartedBeforeHookFinished).toBe(false)
      expect(isStarted).toBe(true)
    })

    it('writes an event handler error to the console', async () => {
      const consoleCalls = installFakeConsole()
      const journal = createCallJournal()
      const cause = new Error('handler failed')
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            start: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'user-1')
            }
          }),
          journal.defineModule({
            id: 'audit',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {
                throw cause
              })
            }
          })
        ]
      })

      await kernel.start()

      const errorCalls = consoleCalls.filter((call) => call.level === 'error')
      expect(errorCalls).toHaveLength(1)
      expect(errorCalls[0]?.values[1]).toMatchObject({
        keyId: 'users.user-removed',
        moduleId: 'audit',
        cause
      })
    })
  })

  describe('stopping', () => {
    it('calls stop hooks in reverse module order', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'app', dependsOn: ['billing', 'shell'] }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] }),
          journal.defineModule({ id: 'shell' }),
          journal.defineModule({ id: 'users' })
        ]
      })
      await kernel.start()

      await kernel.stop()

      expect(journal.entries.slice(8)).toEqual([
        'stop app',
        'stop billing',
        'stop users',
        'stop shell'
      ])
    })

    it('is in the stopped state after stop', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })
      await kernel.start()

      await kernel.stop()

      expect(kernel.getState()).toBe('stopped')
    })

    it('is in the stopping state while stop hooks run', async () => {
      const journal = createCallJournal()
      const observedStates: TKernelState[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            stop: () => {
              observedStates.push(kernel.getState())
            }
          })
        ]
      })
      await kernel.start()

      await kernel.stop()

      expect(observedStates).toEqual(['stopping'])
    })

    it('waits for an asynchronous stop hook before calling the next stop hook', async () => {
      const journal = createCallJournal()
      const billingStopped = createDeferred()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            stop: () => billingStopped.promise
          })
        ]
      })
      await kernel.start()

      const stopping = kernel.stop()
      await flushMicrotasks()
      const stopEntriesBeforeStopped = journal.entries.slice(4)
      billingStopped.resolve()
      await stopping

      expect(stopEntriesBeforeStopped).toEqual(['stop billing'])
      expect(journal.entries.slice(4)).toEqual(['stop billing', 'stop users'])
    })

    it('stops a module that has no stop hook', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          defineModule({ id: 'users', version: '1.0.0', dependsOn: [], register: () => {} }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] })
        ]
      })
      await kernel.start()

      await kernel.stop()

      expect(kernel.getState()).toBe('stopped')
      expect(journal.entries.slice(2)).toEqual(['stop billing'])
    })

    it('does not deliver an event to a module that has already stopped', async () => {
      const journal = createCallJournal()
      const receivedPayloads: string[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            start: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in start')
            },
            stop: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in stop')
            }
          }),
          journal.defineModule({
            id: 'audit',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, (payload) => {
                receivedPayloads.push(payload)
              })
            }
          })
        ]
      })
      await kernel.start()

      await kernel.stop()

      expect(receivedPayloads).toEqual(['published in start'])
    })
  })

  describe('module source', () => {
    it('starts the modules of a static list and keeps the order in which they were passed in when they do not depend on each other', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'shell' }),
          journal.defineModule({ id: 'users' }),
          journal.defineModule({ id: 'audit' })
        ]
      })

      await kernel.start()

      expect(journal.entries).toEqual([
        'register shell',
        'register users',
        'register audit',
        'start shell',
        'start users',
        'start audit'
      ])
    })

    it('is in the created state when it is created with an asynchronous module source', () => {
      const journal = createCallJournal()

      const kernel = createKernel({
        modules: async () => [journal.defineModule({ id: 'users' })]
      })

      expect(kernel.getState()).toBe('created')
    })

    it('does not call the asynchronous module source when it is created', () => {
      const moduleSource = vi.fn(async () => [])

      createKernel({ modules: moduleSource })

      expect(moduleSource).not.toHaveBeenCalled()
    })

    it('calls the asynchronous module source once when it starts', async () => {
      const journal = createCallJournal()
      const moduleSource = vi.fn(async () => [journal.defineModule({ id: 'users' })])
      const kernel = createKernel({ modules: moduleSource })

      await kernel.start()

      expect(moduleSource).toHaveBeenCalledTimes(1)
    })

    it('starts the modules an asynchronous module source returns in module order', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: async () => [
          journal.defineModule({ id: 'billing', dependsOn: ['users'] }),
          journal.defineModule({ id: 'users' })
        ]
      })

      await kernel.start()

      expect(journal.entries).toEqual([
        'register users',
        'register billing',
        'start users',
        'start billing'
      ])
    })

    it('is in the running state after it starts with an asynchronous module source', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: async () => [journal.defineModule({ id: 'users' })]
      })

      await kernel.start()

      expect(kernel.getState()).toBe('running')
    })

    it('keeps the order in which an asynchronous module source returns modules that do not depend on each other', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: async () => [
          journal.defineModule({ id: 'shell' }),
          journal.defineModule({ id: 'users' }),
          journal.defineModule({ id: 'audit' })
        ]
      })

      await kernel.start()

      expect(journal.entries).toEqual([
        'register shell',
        'register users',
        'register audit',
        'start shell',
        'start users',
        'start audit'
      ])
    })

    it('waits for the asynchronous module source before it calls the first register hook', async () => {
      const journal = createCallJournal()
      const sourceReturned = createDeferred()
      const kernel = createKernel({
        modules: async () => {
          await sourceReturned.promise
          return [journal.defineModule({ id: 'users' })]
        }
      })

      const starting = kernel.start()
      await flushMicrotasks()
      const entriesBeforeSourceReturned = [...journal.entries]
      sourceReturned.resolve()
      await starting

      expect(entriesBeforeSourceReturned).toEqual([])
      expect(journal.entries).toEqual(['register users', 'start users'])
    })

    it('stops the modules an asynchronous module source returned in reverse module order', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: async () => [
          journal.defineModule({ id: 'billing', dependsOn: ['users'] }),
          journal.defineModule({ id: 'users' })
        ]
      })
      await kernel.start()

      await kernel.stop()

      expect(journal.entries.slice(-2)).toEqual(['stop billing', 'stop users'])
    })

    it('rejects a concurrent second start with INVALID_STATE while the asynchronous module source has not returned', async () => {
      const journal = createCallJournal()
      const sourceReturned = createDeferred()
      const kernel = createKernel({
        modules: async () => {
          await sourceReturned.promise
          return [journal.defineModule({ id: 'users' })]
        }
      })

      const firstStarting = kernel.start()
      await flushMicrotasks()
      const secondStarting = kernel.start()

      await expectKernelErrorRejection(secondStarting, 'INVALID_STATE')
      sourceReturned.resolve()
      await firstStarting
    })

    it('calls the asynchronous module source once when a concurrent second start is rejected', async () => {
      const journal = createCallJournal()
      const sourceReturned = createDeferred()
      const moduleSource = vi.fn(async () => {
        await sourceReturned.promise
        return [journal.defineModule({ id: 'users' })]
      })
      const kernel = createKernel({ modules: moduleSource })

      const firstStarting = kernel.start()
      const secondStarting = kernel.start()
      await expect(secondStarting).rejects.toThrow()
      sourceReturned.resolve()
      await firstStarting

      expect(moduleSource).toHaveBeenCalledTimes(1)
    })

    it('rejects start with MODULE_SOURCE_FAILED carrying the original cause when the module source rejects', async () => {
      const cause = new Error('module source rejected')
      const kernel = createKernel({
        modules: async () => {
          await Promise.resolve()
          throw cause
        }
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'MODULE_SOURCE_FAILED')
      await expect(starting).rejects.toHaveProperty('cause', cause)
    })

    it('rejects start with MODULE_SOURCE_FAILED carrying the original cause when the module source throws', async () => {
      const cause = new Error('module source threw')
      const kernel = createKernel({
        modules: () => {
          throw cause
        }
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'MODULE_SOURCE_FAILED')
      await expect(starting).rejects.toHaveProperty('cause', cause)
    })

    it('rejects start with MODULE_SOURCE_FAILED carrying no module id', async () => {
      const kernel = createKernel({
        modules: async () => {
          throw new Error('module source rejected')
        }
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'MODULE_SOURCE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', undefined)
    })

    it('rejects start with MODULE_SOURCE_FAILED carrying the original kernel error when the module source rejects with one', async () => {
      const cause = new KernelError('INVALID_ID', { message: 'module source rejected' })
      const kernel = createKernel({
        modules: async () => {
          throw cause
        }
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'MODULE_SOURCE_FAILED')
      await expect(starting).rejects.toHaveProperty('cause', cause)
    })

    it('is in the failed state after the module source fails', async () => {
      const kernel = createKernel({
        modules: async () => {
          throw new Error('module source rejected')
        }
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })

    it('rejects start after the module source failed with INVALID_STATE', async () => {
      const kernel = createKernel({
        modules: async () => {
          throw new Error('module source rejected')
        }
      })
      await expect(kernel.start()).rejects.toThrow()

      await expectKernelErrorRejection(kernel.start(), 'INVALID_STATE')
    })

    it('does not call the module source again when start is rejected after the module source failed', async () => {
      const moduleSource = vi.fn(async () => {
        throw new Error('module source rejected')
      })
      const kernel = createKernel({ modules: moduleSource })
      await expect(kernel.start()).rejects.toThrow()

      await expect(kernel.start()).rejects.toThrow()

      expect(moduleSource).toHaveBeenCalledTimes(1)
    })

    it('rejects start with DUPLICATE_MODULE, not MODULE_SOURCE_FAILED, when the asynchronous module source returns two modules with the same id', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: async () => [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({ id: 'users' })
        ]
      })

      await expectKernelErrorRejection(kernel.start(), 'DUPLICATE_MODULE')
    })

    it('rejects start with INVALID_MANIFEST carrying the module id when the asynchronous module source returns an invalid plain definition', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: async () => [journal.createDefinition({ id: 'billing', version: '' })]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_MANIFEST')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
    })

    it('rejects start with LIFECYCLE_FAILED, not MODULE_SOURCE_FAILED, when a register hook of a module from the asynchronous module source fails', async () => {
      const journal = createCallJournal()
      const cause = new Error('users register failed')
      const kernel = createKernel({
        modules: async () => [
          journal.defineModule({
            id: 'users',
            register: () => {
              throw cause
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'users')
    })
  })

  describe('resolution errors', () => {
    it('rejects start with DUPLICATE_MODULE when two modules share an id', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [journal.defineModule({ id: 'users' }), journal.defineModule({ id: 'users' })]
      })

      await expectKernelErrorRejection(kernel.start(), 'DUPLICATE_MODULE')
    })

    it('is in the failed state after start is rejected with DUPLICATE_MODULE', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [journal.defineModule({ id: 'users' }), journal.defineModule({ id: 'users' })]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })

    it('rejects start with MISSING_DEPENDENCY when a dependency is not in the module list', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [journal.defineModule({ id: 'billing', dependsOn: ['users'] })]
      })

      await expectKernelErrorRejection(kernel.start(), 'MISSING_DEPENDENCY')
    })

    it('is in the failed state after start is rejected with MISSING_DEPENDENCY', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [journal.defineModule({ id: 'billing', dependsOn: ['users'] })]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })

    it('rejects start with DEPENDENCY_CYCLE when modules depend on each other', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users', dependsOn: ['billing'] }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] })
        ]
      })

      await expectKernelErrorRejection(kernel.start(), 'DEPENDENCY_CYCLE')
    })

    it('is in the failed state after start is rejected with DEPENDENCY_CYCLE', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users', dependsOn: ['billing'] }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })

    it('calls no hook when resolution fails', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'shell' }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(journal.entries).toEqual([])
    })
  })

  describe('module definition errors', () => {
    it('rejects start with INVALID_ID for the reproduced plain definition with an invalid id and an empty version', async () => {
      const kernel = createKernel({
        modules: [{ id: 'Bad Id', version: '', dependsOn: [], register: () => {} }]
      })

      await expectKernelErrorRejection(kernel.start(), 'INVALID_ID')
    })

    it('rejects start with INVALID_ID carrying no module id when a plain definition has an invalid module id', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.createDefinition({ id: 'Bad Id' })] })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_ID')
      await expect(starting).rejects.toHaveProperty('moduleId', undefined)
    })

    it('rejects start with INVALID_ID carrying no module id when a plain definition has the reserved module id kernel', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.createDefinition({ id: 'kernel' })] })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_ID')
      await expect(starting).rejects.toHaveProperty('moduleId', undefined)
    })

    it('rejects start with INVALID_ID carrying the module id when a plain definition has an invalid dependency id', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.createDefinition({ id: 'billing', dependsOn: ['Users'] })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_ID')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
    })

    it('rejects start with INVALID_MANIFEST carrying the module id, not DEPENDENCY_CYCLE, when a plain definition depends on itself', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [journal.createDefinition({ id: 'billing', dependsOn: ['billing'] })]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_MANIFEST')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
    })

    it('rejects start with INVALID_MANIFEST carrying the module id when a plain definition lists a dependency twice', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.createDefinition({ id: 'billing', dependsOn: ['users', 'users'] })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_MANIFEST')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
    })

    it('rejects start with INVALID_MANIFEST carrying the module id when a plain definition has an empty version', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.createDefinition({ id: 'billing', version: '' })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_MANIFEST')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
    })

    it('checks the module definitions before it resolves the module order', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'billing', dependsOn: ['users'] }),
          journal.createDefinition({ id: 'audit', version: '' })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'INVALID_MANIFEST')
      await expect(starting).rejects.toHaveProperty('moduleId', 'audit')
    })

    it('is in the failed state after start is rejected for an invalid module definition', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.createDefinition({ id: 'billing', version: '', dependsOn: ['users'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })

    it('calls no hook of any module, valid ones included, when a module definition is invalid', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.createDefinition({ id: 'billing', version: '', dependsOn: ['users'] }),
          journal.defineModule({ id: 'app', dependsOn: ['billing'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(journal.entries).toEqual([])
    })

    it('starts a valid module definition written as a plain object and calls its hooks', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.createDefinition({ id: 'billing', dependsOn: ['users'] })
        ]
      })

      await kernel.start()

      expect(kernel.getState()).toBe('running')
      expect(journal.entries).toEqual([
        'register users',
        'register billing',
        'start users',
        'start billing'
      ])
    })
  })

  describe('register failures', () => {
    it('calls no further hook after a register hook fails', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: () => {
              throw new Error('billing register failed')
            }
          }),
          journal.defineModule({ id: 'app', dependsOn: ['billing'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(journal.entries).toEqual(['register users', 'register billing'])
    })

    it('rejects start with LIFECYCLE_FAILED carrying the id of the failed module and the original cause', async () => {
      const journal = createCallJournal()
      const cause = new Error('billing register failed')
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: () => {
              throw cause
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
      await expect(starting).rejects.toHaveProperty('cause', cause)
    })

    it('treats a rejected asynchronous register hook like a thrown error', async () => {
      const journal = createCallJournal()
      const cause = new Error('billing register rejected')
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: async () => {
              await Promise.resolve()
              throw cause
            }
          }),
          journal.defineModule({ id: 'app', dependsOn: ['billing'] })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
      await expect(starting).rejects.toHaveProperty('cause', cause)
      expect(journal.entries).toEqual(['register users', 'register billing'])
    })

    it('attaches no rollback failures to a register failure', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: () => {
              throw new Error('users register failed')
            }
          })
        ]
      })

      await expect(kernel.start()).rejects.toHaveProperty('details.failures', [])
    })

    it('is in the failed state after a register hook fails', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: () => {
              throw new Error('users register failed')
            }
          })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })
  })

  describe('start failures', () => {
    it('stops the previously started modules in reverse order and starts no further module', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({ id: 'billing', dependsOn: ['users'] }),
          journal.defineModule({
            id: 'app',
            dependsOn: ['billing'],
            start: () => {
              throw new Error('app start failed')
            }
          }),
          journal.defineModule({ id: 'reports', dependsOn: ['app'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(journal.entries).toEqual([
        'register users',
        'register billing',
        'register app',
        'register reports',
        'start users',
        'start billing',
        'start app',
        'stop billing',
        'stop users'
      ])
    })

    it('rejects start with LIFECYCLE_FAILED carrying the id of the failed module and the original cause', async () => {
      const journal = createCallJournal()
      const cause = new Error('billing start failed')
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            start: async () => {
              await Promise.resolve()
              throw cause
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
      await expect(starting).rejects.toHaveProperty('cause', cause)
    })

    it('attaches no rollback failures when the rollback succeeds', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            start: () => {
              throw new Error('billing start failed')
            }
          })
        ]
      })

      await expect(kernel.start()).rejects.toHaveProperty('details.failures', [])
    })

    it('is in the failed state after a start hook fails', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            start: () => {
              throw new Error('billing start failed')
            }
          })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })

    it('keeps stopping the started modules when a stop hook fails during the rollback', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            stop: () => {
              throw new Error('billing stop failed')
            }
          }),
          journal.defineModule({
            id: 'app',
            dependsOn: ['billing'],
            start: () => {
              throw new Error('app start failed')
            }
          })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(journal.entries.slice(6)).toEqual(['stop billing', 'stop users'])
    })

    it('attaches the rollback failures with module ids and causes to LIFECYCLE_FAILED', async () => {
      const journal = createCallJournal()
      const appCause = new Error('app start failed')
      const billingCause = new Error('billing stop failed')
      const usersCause = new Error('users stop rejected')
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            stop: async () => {
              await Promise.resolve()
              throw usersCause
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            stop: () => {
              throw billingCause
            }
          }),
          journal.defineModule({
            id: 'app',
            dependsOn: ['billing'],
            start: () => {
              throw appCause
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'app')
      await expect(starting).rejects.toHaveProperty('cause', appCause)
      await expect(starting).rejects.toHaveProperty('details.failures', [
        { moduleId: 'billing', cause: billingCause },
        { moduleId: 'users', cause: usersCause }
      ])
      expect(kernel.getState()).toBe('failed')
    })

    it('does not deliver an event published during the rollback to the module whose start hook failed when it subscribed in its register hook', async () => {
      const journal = createCallJournal()
      const receivingModuleIds: string[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {
                receivingModuleIds.push('users')
              })
            },
            stop: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in rollback')
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {
                receivingModuleIds.push('billing')
              })
            },
            start: () => {
              throw new Error('billing start failed')
            }
          }),
          journal.defineModule({ id: 'audit', dependsOn: ['users'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(receivingModuleIds).toEqual(['users'])
    })

    it('does not deliver an event published during the rollback to the module whose start hook failed when it subscribed in that start hook', async () => {
      const journal = createCallJournal()
      const receivingModuleIds: string[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {
                receivingModuleIds.push('users')
              })
            },
            stop: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in rollback')
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            start: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {
                receivingModuleIds.push('billing')
              })
              throw new Error('billing start failed')
            }
          }),
          journal.defineModule({ id: 'audit', dependsOn: ['users'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(receivingModuleIds).toEqual(['users'])
    })

    it('does not deliver an event published during the rollback to a module that was not started', async () => {
      const journal = createCallJournal()
      const receivingModuleIds: string[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {
                receivingModuleIds.push('users')
              })
            },
            stop: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in rollback')
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            start: () => {
              throw new Error('billing start failed')
            }
          }),
          journal.defineModule({
            id: 'audit',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {
                receivingModuleIds.push('audit')
              })
            }
          })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(receivingModuleIds).toEqual(['users'])
    })

    it('delivers an event published during the rollback to a started module that is not stopped yet', async () => {
      const journal = createCallJournal()
      const receivedPayloads: string[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, (payload) => {
                receivedPayloads.push(payload)
              })
            },
            stop: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in rollback')
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            start: () => {
              throw new Error('billing start failed')
            }
          }),
          journal.defineModule({ id: 'audit', dependsOn: ['users'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(receivedPayloads).toEqual(['published in rollback'])
    })

    it('is in the starting state while stop hooks run during the rollback', async () => {
      const journal = createCallJournal()
      const observedStates: TKernelState[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            stop: () => {
              observedStates.push(kernel.getState())
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            start: () => {
              throw new Error('billing start failed')
            }
          }),
          journal.defineModule({ id: 'audit', dependsOn: ['users'] })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(observedStates).toEqual(['starting'])
    })

    it('rejects start with LIFECYCLE_FAILED carrying the id of the failed module when an event is published during the rollback', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            stop: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in rollback')
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {})
            },
            start: () => {
              throw new Error('billing start failed')
            }
          }),
          journal.defineModule({
            id: 'audit',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {})
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
      await expect(starting).rejects.toHaveProperty('details.failures', [])
    })

    it('is in the failed state after a rollback during which an event is published', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            stop: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'published in rollback')
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {})
            },
            start: () => {
              throw new Error('billing start failed')
            }
          }),
          journal.defineModule({
            id: 'audit',
            dependsOn: ['users'],
            register: (context) => {
              context.eventBus.subscribe(userRemovedKey, () => {})
            }
          })
        ]
      })

      await expect(kernel.start()).rejects.toThrow()

      expect(kernel.getState()).toBe('failed')
    })
  })

  describe('stop errors', () => {
    it('stops the remaining modules when a stop hook fails', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            stop: () => {
              throw new Error('billing stop failed')
            }
          }),
          journal.defineModule({ id: 'app', dependsOn: ['billing'] })
        ]
      })
      await kernel.start()

      await expect(kernel.stop()).rejects.toThrow()

      expect(journal.entries.slice(6)).toEqual(['stop app', 'stop billing', 'stop users'])
    })

    it('rejects stop with STOP_FAILED listing every failed module with its cause', async () => {
      const journal = createCallJournal()
      const appCause = new Error('app stop failed')
      const billingCause = new Error('billing stop rejected')
      const kernel = createKernel({
        modules: [
          journal.defineModule({ id: 'users' }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            stop: async () => {
              await Promise.resolve()
              throw billingCause
            }
          }),
          journal.defineModule({
            id: 'app',
            dependsOn: ['billing'],
            stop: () => {
              throw appCause
            }
          })
        ]
      })
      await kernel.start()

      const stopping = kernel.stop()

      await expectKernelErrorRejection(stopping, 'STOP_FAILED')
      await expect(stopping).rejects.toHaveProperty('details.failures', [
        { moduleId: 'app', cause: appCause },
        { moduleId: 'billing', cause: billingCause }
      ])
    })

    it('is in the stopped state after a stop hook fails', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            stop: () => {
              throw new Error('users stop failed')
            }
          })
        ]
      })
      await kernel.start()

      await expect(kernel.stop()).rejects.toThrow()

      expect(kernel.getState()).toBe('stopped')
    })
  })

  describe('invalid state', () => {
    it('rejects a repeated start with INVALID_STATE', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })
      await kernel.start()

      await expectKernelErrorRejection(kernel.start(), 'INVALID_STATE')
    })

    it('calls no hook again and stays running when a repeated start is rejected', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })
      await kernel.start()

      await expect(kernel.start()).rejects.toThrow()

      expect(journal.entries).toEqual(['register users', 'start users'])
      expect(kernel.getState()).toBe('running')
    })

    it('rejects a concurrent second start with INVALID_STATE', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })

      const firstStarting = kernel.start()
      const secondStarting = kernel.start()

      await expectKernelErrorRejection(secondStarting, 'INVALID_STATE')
      await firstStarting
    })

    it('completes the first start and calls each hook once when a concurrent second start is rejected', async () => {
      const journal = createCallJournal()
      const usersRegistered = createDeferred()
      const kernel = createKernel({
        modules: [journal.defineModule({ id: 'users', register: () => usersRegistered.promise })]
      })

      const firstStarting = kernel.start()
      const secondStarting = kernel.start()
      await expect(secondStarting).rejects.toThrow()
      usersRegistered.resolve()
      await firstStarting

      expect(journal.entries).toEqual(['register users', 'start users'])
      expect(kernel.getState()).toBe('running')
    })

    it('rejects stop before start with INVALID_STATE', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })

      await expectKernelErrorRejection(kernel.stop(), 'INVALID_STATE')
    })

    it('calls no hook when stop before start is rejected', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })

      await expect(kernel.stop()).rejects.toThrow()

      expect(journal.entries).toEqual([])
    })

    it('rejects start after stopping with INVALID_STATE', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })
      await kernel.start()
      await kernel.stop()

      await expectKernelErrorRejection(kernel.start(), 'INVALID_STATE')
    })

    it('calls no hook when start after stopping is rejected', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({ modules: [journal.defineModule({ id: 'users' })] })
      await kernel.start()
      await kernel.stop()

      await expect(kernel.start()).rejects.toThrow()

      expect(journal.entries).toEqual(['register users', 'start users', 'stop users'])
    })

    it('rejects start after a failed start with INVALID_STATE', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: () => {
              throw new Error('users register failed')
            }
          })
        ]
      })
      await expect(kernel.start()).rejects.toThrow()

      await expectKernelErrorRejection(kernel.start(), 'INVALID_STATE')
    })
  })

  describe('state rules', () => {
    it('gives a module in its register hook the service its dependency provided in its register hook, even when the modules were passed in another order', async () => {
      const journal = createCallJournal()
      const usersService = createUsersService()
      const receivedServices: IUsersService[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'billing',
            dependsOn: ['users'],
            register: (context) => {
              receivedServices.push(context.services.get(usersServiceKey))
            }
          }),
          journal.defineModule({
            id: 'users',
            register: (context) => {
              context.services.provide(usersServiceKey, usersService)
            }
          })
        ]
      })

      await kernel.start()

      expect(receivedServices).toHaveLength(1)
      expect(receivedServices[0]).toBe(usersService)
    })

    it('rejects start with LIFECYCLE_FAILED caused by INVALID_STATE when a module provides a service from start', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            start: (context) => {
              context.services.provide(usersServiceKey, createUsersService())
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'users')
      await expect(starting).rejects.toHaveProperty('cause.code', 'INVALID_STATE')
    })

    it('rejects start with LIFECYCLE_FAILED caused by INVALID_STATE when a module reads contributions during registering', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'shell',
            register: (context) => {
              context.extensionPoints.declare(menuKey)
              context.extensionPoints.read(menuKey)
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'shell')
      await expect(starting).rejects.toHaveProperty('cause.code', 'INVALID_STATE')
    })

    it('rejects start with LIFECYCLE_FAILED caused by INVALID_STATE when a module contributes after registering', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'shell',
            register: (context) => {
              context.extensionPoints.declare(menuKey)
            }
          }),
          journal.defineModule({
            id: 'billing',
            dependsOn: ['shell'],
            start: (context) => {
              context.extensionPoints.contribute(menuKey, { title: 'Invoices' })
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'billing')
      await expect(starting).rejects.toHaveProperty('cause.code', 'INVALID_STATE')
    })

    it('gives contributions in module order, then in contribution order within a module, even when the modules were passed in another order', async () => {
      const journal = createCallJournal()
      const readContributions: unknown[] = []
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'billing',
            dependsOn: ['shell', 'users'],
            register: (context) => {
              context.extensionPoints.contribute(menuKey, { title: 'Invoices' })
              context.extensionPoints.contribute(menuKey, { title: 'Payments' })
            }
          }),
          journal.defineModule({
            id: 'users',
            dependsOn: ['shell'],
            register: (context) => {
              context.extensionPoints.contribute(menuKey, { title: 'Users' })
              context.extensionPoints.contribute(menuKey, { title: 'Roles' })
            }
          }),
          journal.defineModule({
            id: 'shell',
            register: (context) => {
              context.extensionPoints.declare(menuKey)
            },
            start: (context) => {
              readContributions.push(...context.extensionPoints.read(menuKey))
            }
          })
        ]
      })

      await kernel.start()

      expect(readContributions).toEqual([
        { moduleId: 'users', contribution: { title: 'Users' } },
        { moduleId: 'users', contribution: { title: 'Roles' } },
        { moduleId: 'billing', contribution: { title: 'Invoices' } },
        { moduleId: 'billing', contribution: { title: 'Payments' } }
      ])
    })

    it('rejects start with LIFECYCLE_FAILED caused by INVALID_STATE when a module publishes an event from register', async () => {
      const journal = createCallJournal()
      const kernel = createKernel({
        modules: [
          journal.defineModule({
            id: 'users',
            register: async (context) => {
              await context.eventBus.publish(userRemovedKey, 'user-1')
            }
          })
        ]
      })

      const starting = kernel.start()

      await expectKernelErrorRejection(starting, 'LIFECYCLE_FAILED')
      await expect(starting).rejects.toHaveProperty('moduleId', 'users')
      await expect(starting).rejects.toHaveProperty('cause.code', 'INVALID_STATE')
    })
  })
})
