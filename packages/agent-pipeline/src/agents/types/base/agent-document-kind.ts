import type { TAgentDocumentKind, TAgentDocumentKindDetails } from './agent-document-kind.types.js'

const MAX_CHARACTER_COUNT = 8_000

const NOTHING_TO_SAY = 'Write "None" when nothing is.'

export const AGENT_DOCUMENT_KINDS = {
  task: {
    kind: 'task',
    description: 'What is to be done and how to tell that it is done.'
  },
  plan: {
    kind: 'plan',
    description:
      'In which order, with which priority and with which dependencies the tasks are done, without repeating their content.',
    unfinishedGuidance:
      'When the plan is not finished, say so and name the parts of the work it does not cover, in a section headed "Not covered".'
  },
  analysis: {
    kind: 'analysis',
    description: 'How the system works now, as its code and its data show it.',
    unfinishedGuidance:
      'When the analysis is not finished, name the parts you did not trace, in a section headed "Not covered".'
  },
  design: {
    kind: 'design',
    description: 'How the system is to work, and what is to change for it.',
    unfinishedGuidance:
      'When the design is not finished, name the parts you did not design, in a section headed "Not covered".'
  },
  diagnosis: {
    kind: 'diagnosis',
    description: 'Why the system is broken: the cause of a failure and the evidence for it.',
    form: {
      maxCharacterCount: MAX_CHARACTER_COUNT,
      sections: [
        {
          heading: 'Symptom',
          guidance: 'What fails and how it shows: the error, the wrong result or the behavior.'
        },
        {
          heading: 'Reproduction',
          guidance:
            'The steps that make the failure happen, in order. Write "None" when you could not make it happen.'
        },
        { heading: 'Cause', guidance: 'Why it fails: the file and the code at fault.' },
        {
          heading: 'Evidence',
          guidance: 'What shows that this is the cause: the lines of code, the logs or the data.'
        },
        { heading: 'Proposed fix', guidance: 'What to change to fix it, file by file.' }
      ]
    },
    unfinishedGuidance:
      'When the diagnosis is not finished, say whether the cause is confirmed and name what you did not check, in a section headed "Not covered".'
  },
  report: {
    kind: 'report',
    description: 'What was done and why.',
    form: {
      maxCharacterCount: MAX_CHARACTER_COUNT,
      sections: [
        { heading: 'Changes', guidance: 'What you changed, file by file.' },
        {
          heading: 'Decisions',
          guidance: 'What you decided and why. Write "None" when nothing was decided.'
        },
        { heading: 'Open questions', guidance: `What is unclear or left open. ${NOTHING_TO_SAY}` }
      ]
    },
    unfinishedGuidance:
      'When the work is not finished, list what is not done, in a section headed "Not covered".'
  },
  handover: {
    kind: 'handover',
    description: 'How to go on with work that is not finished.',
    form: {
      maxCharacterCount: MAX_CHARACTER_COUNT,
      sections: [
        { heading: 'Done', guidance: 'What is finished, file by file.' },
        { heading: 'In progress', guidance: 'What is started and where it stopped.' },
        { heading: 'Next steps', guidance: 'The next steps in order.' },
        { heading: 'Open questions', guidance: `What is unclear. ${NOTHING_TO_SAY}` }
      ]
    }
  },
  findings: {
    kind: 'findings',
    description: "What is wrong, in someone's work or in a running system.",
    form: {
      maxCharacterCount: MAX_CHARACTER_COUNT,
      sections: [
        {
          heading: 'Findings',
          guidance:
            'Every finding: the file, what is wrong and what is expected instead. Write "None" when there are none.'
        }
      ]
    },
    unfinishedGuidance:
      'When the check is not finished, list what you did not check, in a section headed "Not covered", so that a short list of findings is not read as "nothing is wrong".'
  },
  reference: {
    kind: 'reference',
    description: 'A document given from outside, to read as it is. It has no form.'
  }
} as const satisfies Readonly<Record<TAgentDocumentKind, TAgentDocumentKindDetails>>
