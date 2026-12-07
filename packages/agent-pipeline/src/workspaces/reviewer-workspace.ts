import { LocalFilesystem, Workspace } from '@mastra/core/workspace'

import { workspaceDirectory } from '@/config'

export const reviewerWorkspace = new Workspace({
  id: 'reviewer-workspace',
  name: 'Reviewer workspace',
  filesystem: new LocalFilesystem({ basePath: workspaceDirectory, readOnly: true })
})
