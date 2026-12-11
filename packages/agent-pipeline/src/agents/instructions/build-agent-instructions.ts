import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { formatDocumentMountPath } from '../documents/session-document-paths.js'
import { formatGivenDocumentMountPath } from '../given-documents/given-document-paths.js'
import { FINISH_DOCUMENT_TOOL_NAME } from '../tools/agent-tool-names.js'
import { WORK_MOUNT_PATH } from '../workspace/work-mount-path.js'

import type { TBuildAgentInstructionsOptions } from './agent-instructions.types.js'

const PARAGRAPH_SEPARATOR = '\n\n'
const CMD_SHELL_INSTRUCTIONS = [
  'Commands run in cmd.exe of Windows, not in a Unix shell.',
  'Join commands with "&&", not with ";", and send unwanted output to nul, not to /dev/null.',
  'Do not rely on Unix programs such as ls, cat, grep and head: use dir, type and findstr.'
].join(' ')
const GIT_REPOSITORY_INSTRUCTIONS =
  'The work folder is a git repository: ' +
  'git status and git diff show what was changed in it since the last commit.'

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

function formatWorkFolderInstructions({
  agentPreset: { capabilities },
  commandShell,
  isWorkDirectoryGitRepository
}: TBuildAgentInstructionsOptions): string {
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
  if (canRunCommands && commandShell === 'cmd') {
    sentences.push(CMD_SHELL_INSTRUCTIONS)
  }
  if (canRunCommands && isWorkDirectoryGitRepository) {
    sentences.push(GIT_REPOSITORY_INSTRUCTIONS)
  }
  return sentences.join(' ')
}

export function buildAgentInstructions(options: TBuildAgentInstructionsOptions): string {
  const { agentPreset, hasWorkDirectory, givenDocumentNames } = options
  const { instructions, writtenDocumentKinds } = agentPreset
  return [
    instructions,
    writtenDocumentKinds.length === 0
      ? ''
      : formatDocumentLocationInstructions(writtenDocumentKinds),
    givenDocumentNames.length === 0 ? '' : formatGivenDocumentInstructions(givenDocumentNames),
    hasWorkDirectory ? formatWorkFolderInstructions(options) : ''
  ]
    .filter((paragraph) => paragraph !== '')
    .join(PARAGRAPH_SEPARATOR)
}
