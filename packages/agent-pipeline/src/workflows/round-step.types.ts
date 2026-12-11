import type { DefaultEngineType, Step } from '@mastra/core/workflows'

import type { TTaskRounds } from '@/rounds'

export type TRoundStep = Step<
  'round',
  unknown,
  TTaskRounds,
  TTaskRounds,
  unknown,
  unknown,
  DefaultEngineType
>
