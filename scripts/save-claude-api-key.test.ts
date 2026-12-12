import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

import { isClaudeApiKey, setEnvVariable } from './save-claude-api-key.mjs'

const scriptPath = join(dirname(fileURLToPath(import.meta.url)), 'save-claude-api-key.mjs')
const fakeApiKey = 'sk-ant-api03-fake-key-for-tests'
const temporaryDirectories: string[] = []

function createEnvFilePath(): string {
  const directory = mkdtempSync(join(tmpdir(), 'save-claude-api-key-'))
  temporaryDirectories.push(directory)
  return join(directory, '.env')
}

function runScript(envFilePath: string, input: string): { status: number | null; output: string } {
  const { status, stdout, stderr } = spawnSync(process.execPath, [scriptPath, envFilePath], {
    input,
    encoding: 'utf8'
  })
  return { status, output: `${stdout}${stderr}` }
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('setEnvVariable', () => {
  it('adds the variable to an empty text', () => {
    expect(setEnvVariable('', 'ANTHROPIC_API_KEY', fakeApiKey)).toBe(
      `ANTHROPIC_API_KEY=${fakeApiKey}\n`
    )
  })

  it('appends the variable after the other variables', () => {
    expect(setEnvVariable('PORT=4111\n', 'ANTHROPIC_API_KEY', fakeApiKey)).toBe(
      `PORT=4111\nANTHROPIC_API_KEY=${fakeApiKey}\n`
    )
  })

  it('appends the variable to a text that does not end with a line break', () => {
    expect(setEnvVariable('PORT=4111', 'ANTHROPIC_API_KEY', fakeApiKey)).toBe(
      `PORT=4111\nANTHROPIC_API_KEY=${fakeApiKey}\n`
    )
  })

  it('replaces the variable in place and keeps the other variables', () => {
    expect(
      setEnvVariable(
        'PORT=4111\nANTHROPIC_API_KEY=sk-ant-old\nLOG_LEVEL=debug\n',
        'ANTHROPIC_API_KEY',
        fakeApiKey
      )
    ).toBe(`PORT=4111\nANTHROPIC_API_KEY=${fakeApiKey}\nLOG_LEVEL=debug\n`)
  })

  it('does not replace a variable whose name only starts with the same text', () => {
    expect(
      setEnvVariable('ANTHROPIC_API_KEY_BACKUP=sk-ant-old\n', 'ANTHROPIC_API_KEY', fakeApiKey)
    ).toBe(`ANTHROPIC_API_KEY_BACKUP=sk-ant-old\nANTHROPIC_API_KEY=${fakeApiKey}\n`)
  })

  it('reads a text with Windows line breaks', () => {
    expect(
      setEnvVariable(
        'PORT=4111\r\nANTHROPIC_API_KEY=sk-ant-old\r\n',
        'ANTHROPIC_API_KEY',
        fakeApiKey
      )
    ).toBe(`PORT=4111\nANTHROPIC_API_KEY=${fakeApiKey}\n`)
  })
})

describe('isClaudeApiKey', () => {
  it('accepts a text that starts with the prefix of a Claude API key', () => {
    expect(isClaudeApiKey(fakeApiKey)).toBe(true)
  })

  it('rejects an empty text', () => {
    expect(isClaudeApiKey('')).toBe(false)
  })

  it('rejects a text with another prefix', () => {
    expect(isClaudeApiKey('https://platform.claude.com/settings/keys')).toBe(false)
  })

  it('rejects a key with white space inside', () => {
    expect(isClaudeApiKey('sk-ant-api03 fake')).toBe(false)
  })
})

describe('save-claude-api-key', () => {
  it('writes the key it reads from the input to the env file', () => {
    const envFilePath = createEnvFilePath()

    const { status } = runScript(envFilePath, `${fakeApiKey}\n`)

    expect(status).toBe(0)
    expect(readFileSync(envFilePath, 'utf8')).toBe(`ANTHROPIC_API_KEY=${fakeApiKey}\n`)
  })

  it('keeps the other variables of an env file that exists', () => {
    const envFilePath = createEnvFilePath()
    writeFileSync(envFilePath, 'PORT=4111\nANTHROPIC_API_KEY=sk-ant-old\n')

    runScript(envFilePath, `${fakeApiKey}\n`)

    expect(readFileSync(envFilePath, 'utf8')).toBe(`PORT=4111\nANTHROPIC_API_KEY=${fakeApiKey}\n`)
  })

  it('does not print the key', () => {
    const { output } = runScript(createEnvFilePath(), `${fakeApiKey}\n`)

    expect(output).not.toContain(fakeApiKey)
  })

  it('fails and writes nothing when the input is not a Claude API key', () => {
    const envFilePath = createEnvFilePath()

    const { status } = runScript(envFilePath, 'not-a-key\n')

    expect(status).toBe(1)
    expect(existsSync(envFilePath)).toBe(false)
  })
})
