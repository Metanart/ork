import type { PlaywrightWorkerOptions } from '@playwright/test'

export type TTestingMode = 'CI' | 'HEADLESS' | 'HEADED' | 'UI'

export type TTestingModeConfig = {
  retries: number
  workers: number
  headless: boolean
  video: PlaywrightWorkerOptions['video']
  screenshot: PlaywrightWorkerOptions['screenshot']
  trace: PlaywrightWorkerOptions['trace']
}

const testingModeConfigsByMode: Record<TTestingMode, TTestingModeConfig> = {
  CI: {
    retries: 1,
    workers: 8,
    headless: true,
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry'
  },
  HEADLESS: {
    retries: 0,
    workers: 4,
    headless: true,
    video: 'off',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  HEADED: {
    retries: 0,
    workers: 1,
    headless: false,
    video: 'off',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  UI: {
    retries: 0,
    workers: 1,
    headless: false,
    video: 'off',
    screenshot: 'only-on-failure',
    trace: 'on'
  }
}

function isTestingMode(mode: string): mode is TTestingMode {
  return Object.hasOwn(testingModeConfigsByMode, mode)
}

export function resolveTestingModeConfig(env: NodeJS.ProcessEnv = process.env): TTestingModeConfig {
  const mode = env.TESTING_MODE

  if (!mode) {
    throw new Error('Missing TESTING_MODE. Expected one of: CI, HEADLESS, HEADED, UI.')
  }

  if (!isTestingMode(mode)) {
    throw new Error(`Invalid TESTING_MODE: "${mode}". Expected one of: CI, HEADLESS, HEADED, UI.`)
  }

  return testingModeConfigsByMode[mode]
}
