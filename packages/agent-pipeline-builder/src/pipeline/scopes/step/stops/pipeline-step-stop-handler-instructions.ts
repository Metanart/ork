import type {
  TPipelineStepStopContinuationHandlerInstructions,
  TPipelineStepStopWorkHandlerInstructions
} from './pipeline-step-stop-handlers.types.js'

export const DEFAULT_PIPELINE_STEP_STOP_WORK_HANDLER_INSTRUCTIONS = {
  'check-consistency': 'Your work is then checked for consistency. Leave no change half done.',
  'reconstruct-handover':
    'A handover is then written from the journal and your changes. Leave no change half done, so that your changes show what is done.',
  'keep-partial-result':
    'What you did before the stop is then kept as your result. Leave it in a state that can be used as it is.',
  'discard-result':
    'What you did before the stop is then dropped. Put what must not be lost into your report.',
  'roll-back-to-checkpoint':
    'Your work then goes back to its last checkpoint, and what you did after it is lost.',
  'compensate-actions':
    'Your actions that cannot be undone are then reversed by other actions. Start no action that cannot be undone.'
} as const satisfies TPipelineStepStopWorkHandlerInstructions

export const DEFAULT_PIPELINE_STEP_STOP_CONTINUATION_HANDLER_INSTRUCTIONS = {
  retry: 'The work then starts again from its beginning.',
  escalate:
    'If the work is not done, whoever is above you, a person or an agent, then takes it over from your documents.',
  resume: 'You then go on from where you stopped, with everything you know now.',
  'resume-with-instruction': 'You then go on from where you stopped, with a new instruction.',
  'start-next-from-handover':
    'If the work is not done, a new session then goes on with it from your handover and knows nothing of your work but your files.'
} as const satisfies TPipelineStepStopContinuationHandlerInstructions
