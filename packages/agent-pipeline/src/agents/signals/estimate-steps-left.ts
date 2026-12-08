import type { TSessionLimit, TSessionUsage } from './stop-warning.types.js'

function countWholeSteps(amountLeft: number, amountOfStep: number): number | undefined {
  if (amountOfStep <= 0) {
    return undefined
  }
  return Math.max(1, Math.floor(amountLeft / amountOfStep))
}

export function estimateStepsLeft(
  { measure, maximum }: TSessionLimit,
  { stepNumber, tokenCount, lastStepTokenCount, elapsedMilliseconds }: TSessionUsage
): number | undefined {
  switch (measure) {
    case 'stepNumber':
      return Math.max(1, maximum - stepNumber)
    case 'tokenCount':
      return countWholeSteps(maximum - tokenCount, lastStepTokenCount)
    case 'elapsedMilliseconds':
      return stepNumber === 0
        ? undefined
        : countWholeSteps(maximum - elapsedMilliseconds, elapsedMilliseconds / stepNumber)
  }
}
