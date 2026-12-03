import { execSync } from 'node:child_process'
import process from 'node:process'

const TRUNK_BRANCHES = ['main', 'master', 'develop']

const TYPES = [
  'feature',
  'feat',
  'bugfix',
  'fix',
  'hotfix',
  'release',
  'chore',
  'ai',
  'copilot',
  'cursor',
  'claude',
  'codex'
]

const SEGMENT = '[a-z0-9]+(?:\\.[a-z0-9]+)*'
const BRANCH_REGEX = new RegExp(
  `^(?:${TRUNK_BRANCHES.join('|')}|(?:${TYPES.join('|')})/${SEGMENT}(?:-${SEGMENT})*)$`
)

function getCurrentBranch() {
  try {
    return execSync('git symbolic-ref --short -q HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

const branch = process.argv[2] ?? getCurrentBranch()

if (branch && !BRANCH_REGEX.test(branch)) {
  process.stderr.write(`
Invalid branch name: "${branch}"

Branch names must follow Conventional Branch (https://conventionalbranch.org/):

  <type>/<description>

  type:        ${TYPES.join(', ')}
  description: lowercase a-z, 0-9, words separated by "-", dots only inside versions
               no leading, trailing or consecutive "-" / "."

  Trunk branches without a prefix: ${TRUNK_BRANCHES.join(', ')}

Examples:
  feature/add-login-page
  fix/issue-123-header-bug
  release/v1.2.0
  chore/upgrade-node-v20.11

Rename the current branch with:
  git branch -m <type>/<description>
`)
  process.exit(1)
}
