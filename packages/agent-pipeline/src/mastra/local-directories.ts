import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const dataDirectory = fileURLToPath(new URL('../../.data/', import.meta.url))
export const workspaceDirectory = fileURLToPath(new URL('../../workspace/', import.meta.url))

mkdirSync(dataDirectory, { recursive: true })
mkdirSync(workspaceDirectory, { recursive: true })
