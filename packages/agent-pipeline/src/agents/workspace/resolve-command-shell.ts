import type { TCommandShell } from './session-workspace.types.js'

const WINDOWS_PLATFORM: NodeJS.Platform = 'win32'

export function resolveCommandShell(platform: NodeJS.Platform): TCommandShell {
  return platform === WINDOWS_PLATFORM ? 'cmd' : 'sh'
}
