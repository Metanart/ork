import type { WorkspaceFilesystem } from '@mastra/core/workspace'

export async function readDocumentText(
  filesystem: WorkspaceFilesystem,
  path: string
): Promise<string> {
  const content = await filesystem.readFile(path, { encoding: 'utf8' })
  return typeof content === 'string' ? content : content.toString('utf8')
}
