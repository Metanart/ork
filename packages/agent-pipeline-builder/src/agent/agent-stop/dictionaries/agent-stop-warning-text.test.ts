import { describe, expect, it } from 'vitest'

import { AGENT_STOP_WARNING_TEXTS } from './agent-stop-warning-text.js'

describe('AGENT_STOP_WARNING_TEXTS', () => {
  it('says how much of a limit is used', () => {
    expect(AGENT_STOP_WARNING_TEXTS.usedShare({ usedPercent: 80, limitNoun: 'steps' })).toBe(
      'and it has used 80% of its steps.'
    )
  })

  it('says that the scope is close to its limit', () => {
    expect(
      AGENT_STOP_WARNING_TEXTS.closeToLimit({
        scopeName: 'this session',
        usedShare: 'and it has used 80% of its time.'
      })
    ).toBe('You are close to the limit of this session, and it has used 80% of its time.')
  })

  it('says how many steps are left', () => {
    expect(
      AGENT_STOP_WARNING_TEXTS.stepsLeft({
        stepsLeft: 6,
        scopeName: 'this session',
        usedShare: 'and it has used 80% of its steps.'
      })
    ).toBe('About 6 steps are left in this session, and it has used 80% of its steps.')
  })

  it('says that one step is left', () => {
    expect(
      AGENT_STOP_WARNING_TEXTS.stepsLeft({
        stepsLeft: 1,
        scopeName: 'this session',
        usedShare: 'and it has used 96% of its steps.'
      })
    ).toBe('About 1 step is left in this session, and it has used 96% of its steps.')
  })

  it('says what happens to the scope at the limit', () => {
    expect(
      AGENT_STOP_WARNING_TEXTS.atLimit({
        scopeName: 'this session',
        modeWarning: 'will be stopped and will not go on.'
      })
    ).toBe('At the limit, this session will be stopped and will not go on.')
  })

  it('asks to complete and finish a document', () => {
    expect(
      AGENT_STOP_WARNING_TEXTS.completeDocument({
        documentKind: 'handover',
        documentPath: '/session/handover.md'
      })
    ).toBe('Complete the handover at /session/handover.md and finish it with finish-document.')
  })
})
