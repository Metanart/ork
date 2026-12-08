import type { RequestContext } from '@mastra/core/request-context'
import { createTool, type Tool } from '@mastra/core/tools'
import type { WorkspaceFilesystem } from '@mastra/core/workspace'

import { readContractSection } from '@/contracts'
import {
  readFinishedDocumentPaths,
  readSessionVerdict,
  submitSessionVerdict,
  type TSessionVerdict
} from '@/workspaces'

import { formatDocumentPath } from '../../documents/format-document-path.js'
import { readDocumentText } from '../../documents/read-document-text.js'

import {
  submitVerdictInputSchema,
  submitVerdictResultSchema
} from './submit-verdict-tool.schemas.js'
import type {
  TSubmitVerdictInput,
  TSubmitVerdictProblem,
  TSubmitVerdictResult
} from './submit-verdict-tool.types.js'

const SUBMIT_VERDICT_DESCRIPTION = `Submits your verdict on the work: "approve" when the findings hold none, "request-changes" when they hold any finding. Whatever keeps the work from being approved, a disagreement with the work as a whole included, is written as a finding.

The verdict needs finished findings: write /session/findings.md and finish it with finish-document first. "approve" is accepted only when the section "Findings" says "None", and "request-changes" only when it does not.

When a check fails, no verdict is submitted and the result names the problem by its code. Fix it and call the tool again.

A submitted verdict cannot be changed: every later call fails with VERDICT_ALREADY_SUBMITTED. Submit the verdict as your last action in the session.`

const FINDINGS_PATH = formatDocumentPath('findings')

const FINDINGS_HEADING = 'Findings'

const NO_FINDINGS_PATTERN = /^none\.?$/i

type TVerdictCheck = {
  readonly verdict: TSessionVerdict
  readonly requestContext: RequestContext
  readonly filesystem: WorkspaceFilesystem
}

async function hasFindings(filesystem: WorkspaceFilesystem): Promise<boolean> {
  const findingsText = readContractSection(
    await readDocumentText(filesystem, FINDINGS_PATH),
    FINDINGS_HEADING
  )
  return findingsText === undefined || !NO_FINDINGS_PATTERN.test(findingsText)
}

async function findVerdictProblem({
  verdict,
  requestContext,
  filesystem
}: TVerdictCheck): Promise<TSubmitVerdictProblem | undefined> {
  if (!readFinishedDocumentPaths(requestContext).includes(FINDINGS_PATH)) {
    return { code: 'FINDINGS_NOT_FINISHED', path: FINDINGS_PATH }
  }
  const submittedVerdict = readSessionVerdict(requestContext)
  if (submittedVerdict !== undefined) {
    return { code: 'VERDICT_ALREADY_SUBMITTED', submittedVerdict }
  }
  const isWithFindings = await hasFindings(filesystem)
  if (verdict === 'approve' && isWithFindings) {
    return { code: 'APPROVE_WITH_FINDINGS', path: FINDINGS_PATH }
  }
  if (verdict === 'request-changes' && !isWithFindings) {
    return { code: 'REQUEST_CHANGES_WITHOUT_FINDINGS', path: FINDINGS_PATH }
  }
  return undefined
}

export function createSubmitVerdictTool(): Tool<TSubmitVerdictInput, TSubmitVerdictResult> {
  return createTool({
    id: 'submit-verdict',
    description: SUBMIT_VERDICT_DESCRIPTION,
    inputSchema: submitVerdictInputSchema,
    outputSchema: submitVerdictResultSchema,
    execute: async ({ verdict }, { requestContext, workspace }): Promise<TSubmitVerdictResult> => {
      const filesystem = workspace?.filesystem
      if (requestContext === undefined || filesystem === undefined) {
        throw new Error('submit-verdict runs only in a session with a workspace')
      }
      const problem = await findVerdictProblem({ verdict, requestContext, filesystem })
      if (problem !== undefined) {
        return { status: 'not-submitted', verdict, problems: [problem] }
      }
      submitSessionVerdict(requestContext, verdict)
      return { status: 'submitted', verdict }
    }
  })
}
