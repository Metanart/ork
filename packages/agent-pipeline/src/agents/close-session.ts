import type { IMastraLogger } from '@mastra/core/logger'
import type { RequestContext } from '@mastra/core/request-context'

import { markUnfinishedDocument } from '@/workspaces'

type TSessionClosing = {
  readonly requestContext: RequestContext
  readonly documentPaths: readonly string[]
  readonly logger: IMastraLogger
}

export async function closeSession({
  requestContext,
  documentPaths,
  logger
}: TSessionClosing): Promise<void> {
  const markings = await Promise.allSettled(
    documentPaths.map((path) => markUnfinishedDocument(requestContext, path))
  )
  markings.forEach((marking, index) => {
    if (marking.status === 'rejected') {
      logger.error('Could not mark an unfinished document when its session closed', {
        path: documentPaths[index],
        error: marking.reason
      })
    }
  })
}
