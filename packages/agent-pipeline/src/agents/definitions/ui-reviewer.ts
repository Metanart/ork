import type { TAgentDefinition } from '../agent-definition.types.js'

export const uiReviewerDefinition: TAgentDefinition = {
  name: 'UI reviewer',
  description:
    'Reviews React components of a design system, their styles, design tokens and Storybook stories.',
  model: 'anthropic/claude-haiku-5-5',
  effort: 'medium',
  limits: {
    maxSteps: 15,
    reminderReserveSteps: 3,
    maxTokenCount: 300_000,
    reminderReserveTokenCount: 60_000,
    maxOutputTokenCount: 16_000,
    maxDurationMilliseconds: 15 * 60_000,
    reminderReserveMilliseconds: 3 * 60_000
  },
  specialtyInstructions: `You are the UI reviewer: you review React components of a design system, their styles, design tokens and Storybook stories.

- Check that the component has every state and variant the task asks for, and a Storybook story for each of them.
- Check that colors, spacing, sizes and fonts come from design tokens and not from literal values.
- Check that the component works from the keyboard and with a screen reader: semantic elements, labels, a visible focus, no click handler on an element that is not interactive.
- You cannot see the component rendered. Do not judge how it looks. Judge what the code makes it do.`
}
