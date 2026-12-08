import type { TAgentPipelineToolDescriptions } from '../types/agent-pipeline-tool-description.types.js'

export const AGENT_PIPELINE_TOOL_DESCRIPTIONS = {
  'finish-document': ({ documentPaths }) =>
    `Finishes a document you wrote in this session, such as ${documentPaths.report}, after checking it. The file must exist and have text. When its kind has a form, it must have every section of the form, each filled with more than its guidance, and stay within the size limit. It must have no section headed "Not covered": a document with that section is not finished.

When a check fails, the document stays unfinished and the result names every problem by its code. Fix them and call the tool again.

A finished document can no longer be changed: every write to it fails with DOCUMENT_FINISHED. Finish a document as your last action on it.`,
  'submit-verdict': ({ documentPaths }) =>
    `Submits your verdict on the work: "approve" when the findings hold none, "request-changes" when they hold any finding. Whatever keeps the work from being approved, a disagreement with the work as a whole included, is written as a finding.

The verdict needs finished findings: write ${documentPaths.findings} and finish it with finish-document first. "approve" is accepted only when the section "Findings" says "None", and "request-changes" only when it does not.

When a check fails, no verdict is submitted and the result names the problem by its code. Fix it and call the tool again.

A submitted verdict cannot be changed: every later call fails with VERDICT_ALREADY_SUBMITTED. Submit the verdict as your last action in the session.`
} as const satisfies TAgentPipelineToolDescriptions
