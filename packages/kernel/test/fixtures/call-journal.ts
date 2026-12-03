import type { IModuleContext } from '../../src/module-context/module-context.js'
import type {
  IModuleDefinition,
  TModuleHook
} from '../../src/module-definition/module-definition.js'
import { defineModule } from '../../src/module-definition/module-definition.js'

export type TJournalHookName = 'register' | 'start' | 'stop'

export interface IJournalModuleOptions {
  readonly id: string
  readonly version?: string
  readonly dependsOn?: readonly string[]
  readonly register?: TModuleHook<IModuleContext>
  readonly start?: TModuleHook<IModuleContext>
  readonly stop?: TModuleHook<IModuleContext>
}

export interface ICallJournal {
  readonly entries: readonly string[]
  readonly record: (entry: string) => void
  readonly defineModule: (options: IJournalModuleOptions) => IModuleDefinition<IModuleContext>
  readonly createDefinition: (options: IJournalModuleOptions) => IModuleDefinition<IModuleContext>
}

export function createCallJournal(): ICallJournal {
  const entries: string[] = []

  function record(entry: string): void {
    entries.push(entry)
  }

  function createJournalHook(
    hookName: TJournalHookName,
    moduleId: string,
    hook: TModuleHook<IModuleContext> | undefined
  ): TModuleHook<IModuleContext> {
    return (context) => {
      record(`${hookName} ${moduleId}`)
      return hook?.(context)
    }
  }

  function createDefinition(options: IJournalModuleOptions): IModuleDefinition<IModuleContext> {
    return {
      id: options.id,
      version: options.version ?? '1.0.0',
      dependsOn: options.dependsOn ?? [],
      register: createJournalHook('register', options.id, options.register),
      start: createJournalHook('start', options.id, options.start),
      stop: createJournalHook('stop', options.id, options.stop)
    }
  }

  return {
    entries,
    record,
    defineModule: (options) => defineModule<IModuleContext>(createDefinition(options)),
    createDefinition
  }
}
