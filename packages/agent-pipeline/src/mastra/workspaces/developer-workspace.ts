import { LocalFilesystem, Workspace, WORKSPACE_TOOLS } from '@mastra/core/workspace'

import { workspaceDirectory } from '../local-directories.js'

export const developerWorkspace = new Workspace({
  id: 'developer-workspace',
  name: 'Developer workspace',
  filesystem: new LocalFilesystem({ basePath: workspaceDirectory }),
  tools: {
    [WORKSPACE_TOOLS.FILESYSTEM.WRITE_FILE]: { requireReadBeforeWrite: true },
    [WORKSPACE_TOOLS.FILESYSTEM.EDIT_FILE]: { requireReadBeforeWrite: true }
  }
})
