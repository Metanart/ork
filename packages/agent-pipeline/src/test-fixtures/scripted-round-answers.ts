import { writeFilledDocumentText } from './document-texts.js'
import type { TScriptedAnswer } from './scripted-model.js'
import { DOCUMENT_KIND_PRESET_BY_KIND } from './scripted-round-agent.js'

const WRITE_FILE_TOOL_NAME = 'mastra_workspace_write_file'

export const FILLED_REPORT_TEXT = writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.report)

export const WRITE_REPORT: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: WRITE_FILE_TOOL_NAME,
      input: { path: '/documents/report.md', content: FILLED_REPORT_TEXT }
    }
  ]
}

export const FINISH_REPORT: TScriptedAnswer = {
  toolCalls: [{ toolName: 'finish-document', input: { documentKind: 'report' } }]
}

export const WRITE_HANDOVER: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: WRITE_FILE_TOOL_NAME,
      input: {
        path: '/documents/handover.md',
        content: writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.handover)
      }
    }
  ]
}

export const FINISH_HANDOVER: TScriptedAnswer = {
  toolCalls: [{ toolName: 'finish-document', input: { documentKind: 'handover' } }]
}

export const WRITE_FINDINGS: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: WRITE_FILE_TOOL_NAME,
      input: {
        path: '/documents/findings.md',
        content: writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.findings)
      }
    }
  ]
}

export const FINISH_FINDINGS: TScriptedAnswer = {
  toolCalls: [{ toolName: 'finish-document', input: { documentKind: 'findings' } }]
}

export const WRITE_DESIGN: TScriptedAnswer = {
  toolCalls: [
    {
      toolName: WRITE_FILE_TOOL_NAME,
      input: {
        path: '/documents/design.md',
        content: writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND.design)
      }
    }
  ]
}

export const FINISH_DESIGN: TScriptedAnswer = {
  toolCalls: [{ toolName: 'finish-document', input: { documentKind: 'design' } }]
}

export const SUBMIT_APPROVED: TScriptedAnswer = {
  toolCalls: [{ toolName: 'submit-verdict', input: { verdict: 'approved' } }]
}

export const SUBMIT_CHANGES_REQUIRED: TScriptedAnswer = {
  toolCalls: [{ toolName: 'submit-verdict', input: { verdict: 'changes-required' } }]
}

export const SAY_DONE: TScriptedAnswer = { text: 'The work is done.' }

export function createWriteDocumentAnswer(
  documentKind: 'report' | 'findings' | 'design' | 'handover',
  sectionText: string
): TScriptedAnswer {
  return {
    toolCalls: [
      {
        toolName: WRITE_FILE_TOOL_NAME,
        input: {
          path: '/documents/' + documentKind + '.md',
          content: writeFilledDocumentText(DOCUMENT_KIND_PRESET_BY_KIND[documentKind], sectionText)
        }
      }
    ]
  }
}

export function createReadGivenDocumentAnswer(fileName: string): TScriptedAnswer {
  return {
    toolCalls: [
      { toolName: 'mastra_workspace_read_file', input: { path: '/given-documents/' + fileName } }
    ]
  }
}

export const DEVELOPER_ANSWERS_WITH_REPORT: readonly TScriptedAnswer[] = [
  WRITE_REPORT,
  FINISH_REPORT,
  SAY_DONE
]

export const REVIEWER_ANSWERS_WITH_CHANGES_REQUIRED: readonly TScriptedAnswer[] = [
  WRITE_FINDINGS,
  FINISH_FINDINGS,
  SUBMIT_CHANGES_REQUIRED,
  SAY_DONE
]

export const REVIEWER_ANSWERS_WITH_APPROVAL: readonly TScriptedAnswer[] = [
  WRITE_FINDINGS,
  FINISH_FINDINGS,
  SUBMIT_APPROVED,
  SAY_DONE
]

export const ARCHITECT_ANSWERS_WITH_DESIGN: readonly TScriptedAnswer[] = [
  WRITE_DESIGN,
  FINISH_DESIGN,
  SAY_DONE
]
