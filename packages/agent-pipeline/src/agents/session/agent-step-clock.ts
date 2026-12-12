import type { TAgentStepClock } from './session.types.js'

export function createAgentStepClock(): TAgentStepClock {
  const finishTimes: number[] = []
  return {
    recordFinishTimes: (agentStepCount) => {
      const currentTime = Date.now()
      finishTimes.push(
        ...Array.from({ length: agentStepCount - finishTimes.length }, () => currentTime)
      )
      return finishTimes.slice(0, agentStepCount)
    }
  }
}
