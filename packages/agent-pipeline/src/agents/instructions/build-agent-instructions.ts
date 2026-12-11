import type { TAgentPreset, TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { formatDocumentMountPath } from '../documents/session-document-paths.js'
import { formatGivenDocumentMountPath } from '../given-documents/given-document-paths.js'
import { FINISH_DOCUMENT_TOOL_NAME } from '../tools/agent-tool-names.js'
import { WORK_MOUNT_PATH } from '../workspace/work-mount-path.js'

import type { TBuildAgentInstructionsOptions } from './agent-instructions.types.js'

const PARAGRAPH_SEPARATOR = '\n\n'

function formatDocumentLocation(documentKind: TWrittenDocumentKind): string {
  return '"' + documentKind + '" at ' + formatDocumentMountPath(documentKind)
}

function formatDocumentLocationInstructions(
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
): string {
  return [
    'Your documents are files: ' +
      writtenDocumentKinds.map(formatDocumentLocation).join(', ') +
      '.',
    'Each file already has the headings of its required sections.',
    'Write a document into its file, and finish it with the tool "' +
      FINISH_DOCUMENT_TOOL_NAME +
      '" when it is complete.'
  ].join(' ')
}

function formatGivenDocumentInstructions(givenDocumentNames: readonly string[]): string {
  return (
    'Documents given to you are files that you can read and cannot change: ' +
    givenDocumentNames.map(formatGivenDocumentMountPath).join(', ') +
    '.'
  )
}

function formatWorkFolderInstructions({ capabilities }: TAgentPreset): string {
  const canWriteFiles = capabilities.includes('write-files')
  const hasWorkFiles = canWriteFiles || capabilities.includes('read-files')
  const canRunCommands = capabilities.includes('run-commands')
  const sentences: string[] = []
  if (hasWorkFiles) {
    sentences.push('The work folder is at ' + WORK_MOUNT_PATH + ' for the file tools.')
  }
  if (hasWorkFiles && !canWriteFiles) {
    sentences.push('You can read its files, but you cannot change them.')
  }
  if (canRunCommands && hasWorkFiles) {
    sentences.push(
      'A command runs inside the work folder and names its files without ' +
        WORK_MOUNT_PATH +
        ': the file ' +
        WORK_MOUNT_PATH +
        '/src/main.ts is src/main.ts for a command.'
    )
  }
  if (canRunCommands && !hasWorkFiles) {
    sentences.push('A command runs inside the work folder.')
  }
  return sentences.join(' ')
}

export function buildAgentInstructions({
  agentPreset,
  hasWorkDirectory,
  givenDocumentNames
}: TBuildAgentInstructionsOptions): string {
  const { instructions, writtenDocumentKinds } = agentPreset
  return [
    instructions,
    writtenDocumentKinds.length === 0
      ? ''
      : formatDocumentLocationInstructions(writtenDocumentKinds),
    givenDocumentNames.length === 0 ? '' : formatGivenDocumentInstructions(givenDocumentNames),
    hasWorkDirectory ? formatWorkFolderInstructions(agentPreset) : ''
  ]
    .filter((paragraph) => paragraph !== '')
    .join(PARAGRAPH_SEPARATOR)
}
