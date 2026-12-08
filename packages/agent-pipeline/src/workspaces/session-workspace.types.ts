import type { z } from 'zod'

import type { sessionDirectoriesSchema } from './session-workspace.schemas.js'

export type TSessionDirectories = Readonly<z.infer<typeof sessionDirectoriesSchema>>

export type TWorkAccess = 'read-write' | 'read-only'

export type TSessionWorkspaceErrorCode = 'SESSION_DIRECTORIES_MISSING'
