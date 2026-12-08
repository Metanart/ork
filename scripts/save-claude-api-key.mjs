import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const API_KEY_VARIABLE = 'ANTHROPIC_API_KEY'
const API_KEY_PREFIX = 'sk-ant-'
const API_KEYS_URL = 'https://platform.claude.com/settings/keys'
const CANCEL_EXIT_CODE = 130

const apiKeyPattern = new RegExp(`^${API_KEY_PREFIX}\\S+$`)
const lineBreakPattern = /\r?\n/
const defaultEnvFilePath = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'packages',
  'agent-pipeline-v1',
  '.env'
)

function isClaudeApiKey(text) {
  return apiKeyPattern.test(text)
}

function setEnvVariable(envText, name, value) {
  const assignment = `${name}=${value}`
  const lines = envText.split(lineBreakPattern)
  if (lines.at(-1) === '') {
    lines.pop()
  }
  const hasVariable = lines.some((line) => line.startsWith(`${name}=`))
  const nextLines = hasVariable
    ? lines.map((line) => (line.startsWith(`${name}=`) ? assignment : line))
    : [...lines, assignment]
  return `${nextLines.join('\n')}\n`
}

function openInBrowser(url) {
  const [command, commandArguments] =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]]
  spawn(command, commandArguments, { stdio: 'ignore', detached: true })
    .on('error', () => {})
    .unref()
}

async function readPipedLine() {
  process.stdin.setEncoding('utf8')
  let text = ''
  for await (const chunk of process.stdin) {
    text += chunk
  }
  return text.split(lineBreakPattern)[0] ?? ''
}

function readHiddenLine() {
  return new Promise((resolve) => {
    const { stdin } = process
    let line = ''

    function finish(answer) {
      stdin.off('data', readChunk)
      stdin.setRawMode(false)
      stdin.pause()
      process.stdout.write('\n')
      resolve(answer)
    }

    function readChunk(chunk) {
      for (const character of chunk) {
        if (character === '\r' || character === '\n') {
          finish(line)
          return
        }
        if (character === '\u0003') {
          finish(undefined)
          return
        }
        if (character === '\u007f' || character === '\b') {
          line = line.slice(0, -1)
        } else if (character >= ' ') {
          line += character
        }
      }
    }

    stdin.setRawMode(true)
    stdin.setEncoding('utf8')
    stdin.resume()
    stdin.on('data', readChunk)
  })
}

async function readApiKey() {
  if (!process.stdin.isTTY) {
    return readPipedLine()
  }
  process.stdout.write(
    `Create a Claude API key at ${API_KEYS_URL}\nPaste the key and press Enter. The input is hidden.\n> `
  )
  openInBrowser(API_KEYS_URL)
  return readHiddenLine()
}

async function main() {
  const envFilePath = process.argv[2] ?? defaultEnvFilePath
  const answer = await readApiKey()
  if (answer === undefined) {
    process.stderr.write('Cancelled. Nothing was saved.\n')
    process.exitCode = CANCEL_EXIT_CODE
    return
  }
  const apiKey = answer.trim()
  if (!isClaudeApiKey(apiKey)) {
    process.stderr.write(
      `The input is not a Claude API key: a key starts with ${API_KEY_PREFIX} and has no white space. Nothing was saved.\n`
    )
    process.exitCode = 1
    return
  }
  const envText = existsSync(envFilePath) ? readFileSync(envFilePath, 'utf8') : ''
  writeFileSync(envFilePath, setEnvVariable(envText, API_KEY_VARIABLE, apiKey), { mode: 0o600 })
  process.stdout.write(
    `Saved ${API_KEY_VARIABLE} to ${envFilePath}\nRestart the Mastra dev server to use it.\n`
  )
}

if (import.meta.main) {
  await main()
}

export { isClaudeApiKey, setEnvVariable }
