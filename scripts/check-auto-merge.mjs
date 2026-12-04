import { execFileSync } from 'node:child_process'
import process from 'node:process'

const AUTO_MERGE_LABEL = 'delivery:auto-merge'
const DELIVERY_LABEL_PREFIX = 'delivery:'

const NOT_TESTS_OR_DOCS = 'not-tests-or-docs'
const EXISTING_TEST_CHANGED = 'existing-test-changed'
const INVALID_INPUT = 'invalid-input'

const TEST_FILE_PATTERN = /\.(?:test|test-d)\.ts$|\.test\.tsx$/
const PACKAGE_TEST_DIRECTORY_PATTERN = /^packages\/[^/]+\/test\//
const EXCLUDED_DOCUMENT_DIRECTORIES = ['.claude/', '.github/', 'docs/decisions/']
const EXCLUDED_DOCUMENTS = ['docs/project/intent.md', 'docs/project/delivery-policy.md']
const INSTRUCTIONS_FILE_NAME = 'CLAUDE.md'

function isTestFile(path) {
  return TEST_FILE_PATTERN.test(path) || PACKAGE_TEST_DIRECTORY_PATTERN.test(path)
}

function isDocument(path) {
  return (
    path.endsWith('.md') &&
    path.split('/').at(-1) !== INSTRUCTIONS_FILE_NAME &&
    !EXCLUDED_DOCUMENT_DIRECTORIES.some((directory) => path.startsWith(directory)) &&
    !EXCLUDED_DOCUMENTS.includes(path)
  )
}

function isAllowedPath(path) {
  return isTestFile(path) || isDocument(path)
}

function classify(changedFile) {
  if (changedFile.status === 'added') {
    return isAllowedPath(changedFile.path)
      ? undefined
      : { code: NOT_TESTS_OR_DOCS, file: changedFile.path }
  }
  const namedPath = changedFile.status === 'renamed' ? changedFile.previousPath : changedFile.path
  if (isTestFile(namedPath)) {
    return { code: EXISTING_TEST_CHANGED, file: namedPath }
  }
  const touchedPaths =
    changedFile.status === 'renamed' ? [namedPath, changedFile.path] : [namedPath]
  return touchedPaths.every(isAllowedPath)
    ? undefined
    : { code: NOT_TESTS_OR_DOCS, file: namedPath }
}

function isAutoMergeChecked(labels) {
  return (
    labels.includes(AUTO_MERGE_LABEL) &&
    labels.every((label) => !label.startsWith(DELIVERY_LABEL_PREFIX) || label === AUTO_MERGE_LABEL)
  )
}

export function checkAutoMerge({ labels, changedFiles }) {
  if (!isAutoMergeChecked(labels)) {
    return { passed: true, brokenConditions: [] }
  }
  const filesByCode = new Map()
  for (const changedFile of changedFiles) {
    const violation = classify(changedFile)
    if (!violation) {
      continue
    }
    const files = filesByCode.get(violation.code)
    if (files) {
      files.push(violation.file)
    } else {
      filesByCode.set(violation.code, [violation.file])
    }
  }
  const brokenConditions = [...filesByCode].map(([code, files]) => ({ code, files }))
  return { passed: brokenConditions.length === 0, brokenConditions }
}

function parseChangedFiles(output) {
  const tokens = output.split('\0')
  const changedFiles = []
  let index = 0
  while (index < tokens.length && tokens[index] !== '') {
    const status = tokens[index][0]
    if (status === 'R') {
      changedFiles.push({
        status: 'renamed',
        previousPath: tokens[index + 1],
        path: tokens[index + 2]
      })
      index += 3
    } else if (status === 'C') {
      changedFiles.push({ status: 'added', path: tokens[index + 2] })
      index += 3
    } else {
      changedFiles.push({ status: status === 'A' ? 'added' : 'modified', path: tokens[index + 1] })
      index += 2
    }
  }
  return changedFiles
}

function readChangedFiles(baseSha, headSha) {
  const output = execFileSync(
    'git',
    [
      'diff',
      '--name-status',
      '-z',
      '--find-renames',
      '--find-copies',
      `${baseSha}...${headSha}`,
      '--'
    ],
    { encoding: 'utf8', maxBuffer: 1024 * 1024 * 256 }
  )
  return parseChangedFiles(output)
}

function readLabels() {
  const raw = process.env.PR_LABELS
  if (raw === undefined) {
    return undefined
  }
  try {
    const labels = JSON.parse(raw)
    return Array.isArray(labels) && labels.every((label) => typeof label === 'string')
      ? labels
      : undefined
  } catch {
    return undefined
  }
}

function failWithInvalidInput() {
  process.stderr.write(`${INVALID_INPUT}\n`)
  process.exitCode = 1
}

function formatBrokenConditions(brokenConditions) {
  return brokenConditions
    .map(({ code, files }) => `${code}\n${files.map((file) => `  ${file}`).join('\n')}`)
    .join('\n')
}

function main() {
  const [baseSha, headSha] = process.argv.slice(2)
  const labels = readLabels()
  if (!labels || !baseSha || !headSha) {
    failWithInvalidInput()
    return
  }
  const result = checkAutoMerge({
    labels,
    changedFiles: readChangedFiles(baseSha, headSha)
  })
  if (result.passed) {
    process.stdout.write('The diff meets the conditions of delivery:auto-merge.\n')
    return
  }
  process.stderr.write(
    `The diff breaks the conditions of delivery:auto-merge:\n${formatBrokenConditions(result.brokenConditions)}\n`
  )
  process.exitCode = 1
}

if (import.meta.main) {
  main()
}
