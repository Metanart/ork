import type { TDocumentKindForms } from './document-kind-presets.types.js'

const NOT_COVERED_SECTION_HEADING = 'Not covered'

export const DEFAULT_DOCUMENT_KIND_FORMS = {
  task: {
    purpose: 'What is to be done and how to tell that it is done.',
    sections: [
      {
        heading: 'Goal',
        isRequired: true,
        instructions: 'Why the work is needed and what it gives when it is done.'
      },
      {
        heading: 'What to do',
        isRequired: true,
        instructions: 'What is to be made or changed, and what is outside the task.'
      },
      {
        heading: 'Done when',
        isRequired: true,
        instructions: 'The conditions that can be checked to tell that the task is done.'
      }
    ]
  },
  plan: {
    purpose:
      'In which order, with which priority and with which dependencies the tasks are done, without repeating their content.',
    sections: [
      {
        heading: 'Tasks',
        isRequired: true,
        instructions:
          'The tasks in the order in which they are done, each with its priority. Refer to a task and do not repeat its content.'
      },
      {
        heading: 'Dependencies',
        isRequired: true,
        instructions: 'Which task waits for which, and which tasks can be done at the same time.'
      },
      {
        heading: NOT_COVERED_SECTION_HEADING,
        isRequired: false,
        instructions:
          'When the plan is not finished, say so and name here the parts of the work that it does not cover.'
      }
    ]
  },
  analysis: {
    purpose: 'How the system works now, as its code and its data show it.',
    sections: [
      {
        heading: 'Question',
        isRequired: true,
        instructions: 'What had to be found out about the system.'
      },
      {
        heading: 'How it works now',
        isRequired: true,
        instructions: 'How the system works now, as its code and its data show it.'
      },
      {
        heading: 'Evidence',
        isRequired: true,
        instructions: 'The files, the data and the commands that show it.'
      },
      {
        heading: NOT_COVERED_SECTION_HEADING,
        isRequired: false,
        instructions:
          'When the analysis is not finished, name here the parts that you did not trace.'
      }
    ]
  },
  design: {
    purpose: 'How the system is to work, and what is to change for it.',
    sections: [
      {
        heading: 'Goal',
        isRequired: true,
        instructions: 'What the system is to do after the change, and why.'
      },
      {
        heading: 'How it is to work',
        isRequired: true,
        instructions: 'How the system is to work after the change.'
      },
      {
        heading: 'What changes',
        isRequired: true,
        instructions:
          'The parts of the system that change, and the parts that are added or removed.'
      },
      {
        heading: 'Decisions',
        isRequired: true,
        instructions: 'The choices that were made, the options that were rejected, and the reasons.'
      },
      {
        heading: NOT_COVERED_SECTION_HEADING,
        isRequired: false,
        instructions:
          'When the design is not finished, name here the parts that you did not design.'
      }
    ]
  },
  diagnosis: {
    purpose: 'Why the system is broken: the cause of a failure and the evidence for it.',
    sections: [
      {
        heading: 'Failure',
        isRequired: true,
        instructions: 'What is broken and how the failure shows itself.'
      },
      {
        heading: 'Cause',
        isRequired: true,
        instructions: 'The cause of the failure, and whether it is confirmed.'
      },
      {
        heading: 'Evidence',
        isRequired: true,
        instructions:
          'What shows the cause: the logs, the code and the steps that repeat the failure.'
      },
      {
        heading: NOT_COVERED_SECTION_HEADING,
        isRequired: false,
        instructions:
          'When the diagnosis is not finished, say here whether the cause is confirmed and name what you did not check.'
      }
    ]
  },
  report: {
    purpose: 'What was done and why.',
    sections: [
      {
        heading: 'What was done',
        isRequired: true,
        instructions: 'What was made or changed, and where.'
      },
      {
        heading: 'Decisions',
        isRequired: true,
        instructions: 'The choices that were made during the work, and the reasons for them.'
      },
      {
        heading: 'What was checked',
        isRequired: true,
        instructions: 'What was verified and how, and what was not verified and why.'
      },
      {
        heading: NOT_COVERED_SECTION_HEADING,
        isRequired: false,
        instructions: 'When the work is not finished, list here what is not done.'
      }
    ]
  },
  handover: {
    purpose: 'How to go on with work that is not finished.',
    sections: [
      {
        heading: 'State of the work',
        isRequired: true,
        instructions: 'What is done, what is started and not finished, and what is not started.'
      },
      {
        heading: 'Next steps',
        isRequired: true,
        instructions: 'What to do next, in order.'
      },
      {
        heading: 'What to know',
        isRequired: true,
        instructions:
          'What the next agent must know before going on: the decisions made, the traps found, and what was tried and did not work.'
      }
    ]
  },
  findings: {
    purpose: "What is wrong, in someone's work or in a running system.",
    sections: [
      {
        heading: 'What was checked',
        isRequired: true,
        instructions: 'What was checked, and against what.'
      },
      {
        heading: 'Findings',
        isRequired: true,
        instructions:
          'The problems found, each with its place, its evidence and its weight. When none is found, say so.'
      },
      {
        heading: NOT_COVERED_SECTION_HEADING,
        isRequired: false,
        instructions:
          'When the check is not finished, list here what you did not check, so that a short list of findings is not read as "nothing is wrong".'
      }
    ]
  }
} as const satisfies TDocumentKindForms
