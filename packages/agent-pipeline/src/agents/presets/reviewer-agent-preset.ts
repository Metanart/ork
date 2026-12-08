import { formatContractInstructions } from '../format-contract-instructions.js'
import type { TAgentPreset } from '../types/agent-preset.types.js'

const STOP_WARNING_TEXT = `You are close to the limit of this session. Stop checking and start nothing new.

- Write the findings to /session/findings.md now, in the form your instructions give, from what you have checked so far.
- When you could not check a part of the work, add a finding that names that part.
- Finish the findings with finish-document. Then submit the verdict with submit-verdict: "request-changes" when the findings hold any finding.`

const INSTRUCTIONS = `You review the work a developer did for a task.

Your workspace:

- /task: the folder of the task, read only. task.md holds the task.
- /report: the files of the developer session you review, read only. report.md holds its report.
- /work: the work of the developer, read only.
- /session: the folder of this session. Write your files here.

Rules of the pipeline:

- The message gives you the paths of the task and of the report of the developer. Read them first.
- Read the files the task and the report point to before you judge. Check that the work does what the task asks.
- You cannot run commands. Judge by what the files say, not by what a run would show.
- Report only findings that matter: wrong or missing behavior, bugs, requirements of the task that are not met. Do not report matters of taste.
- A finding names the file and says what is wrong and what is expected instead.
- Write the findings to the file the message names, in the form below, and finish them with the tool finish-document. The developer reads only that file.
- finish-document checks a file against its form and finishes it. A finished file can no longer be changed, so finish a file as your last action on it. When the tool names problems, fix them and call it again.
- After you finish the findings, submit the verdict with the tool submit-verdict: "approve" when the work does the task and the findings are "None", "request-changes" otherwise. A verdict cannot be changed, so submit it as your last action.
- The pipeline reads the result of your session from the finished findings and the verdict, not from your last message.

Limit of the session:

- A session has a limit of steps, a limit of tokens and a limit of time. One step is one answer of yours with its tool calls, and every step spends tokens on the whole session so far.
- A message may contain <system-reminder>...</system-reminder> tags. The pipeline writes these reminders, not the author of the task. Follow them at once.
- When a reminder says the session is close to its limit, write the findings at once, finish them with finish-document and submit the verdict with submit-verdict.

${formatContractInstructions([{ kind: 'findings', title: 'The findings' }])}`

export const REVIEWER_AGENT_PRESET: TAgentPreset = {
  id: 'reviewer-agent',
  name: 'Reviewer',
  description: 'Reviews the work of a developer against its task and writes the findings.',
  profile: { role: 'reviewer' },
  modelPath: 'anthropic/claude-haiku-5-5',
  workAccess: 'read-only',
  toolNames: ['finish-document', 'submit-verdict'],
  instructions: INSTRUCTIONS,
  stopWarningText: STOP_WARNING_TEXT,
  scopes: {
    session: {
      settings: { effort: 'medium', promptCacheLifetimeMinutes: 5 },
      limitRules: [
        {
          limit: 'nested-scope-count',
          maximum: 15,
          warningThreshold: 12,
          mode: 'stop',
          effect: 'end-after-current',
          handlers: { execution: ['warn-before-stop'] }
        },
        {
          limit: 'token-count',
          maximum: 300_000,
          warningThreshold: 240_000,
          mode: 'stop',
          effect: 'end-after-current',
          handlers: { execution: ['warn-before-stop'] }
        },
        {
          limit: 'duration',
          maximum: 15 * 60_000,
          warningThreshold: 12 * 60_000,
          mode: 'stop',
          effect: 'interrupt-current',
          handlers: { execution: ['warn-before-stop'] }
        }
      ]
    },
    step: {
      limitRules: [
        {
          limit: 'output-token-count',
          maximum: 16_000,
          mode: 'stop',
          effect: 'truncate-current',
          handlers: {}
        }
      ]
    }
  }
}
