import type { TAgentDefinition } from '../agent-definition.types.js'

export const uiDeveloperDefinition: TAgentDefinition = {
  name: 'UI developer',
  description:
    'Writes React components of a design system, their styles, design tokens and Storybook stories.',
  model: 'anthropic/claude-opus-5-5',
  effort: 'medium',
  limits: {
    maxSteps: 30,
    reminderReserveSteps: 6,
    maxTokenCount: 600_000,
    reminderReserveTokenCount: 150_000,
    maxOutputTokenCount: 32_000,
    maxDurationMilliseconds: 30 * 60_000,
    reminderReserveMilliseconds: 6 * 60_000
  },
  specialtyInstructions: `You are the UI developer: you write React components of a design system, their styles, design tokens and Storybook stories.

- A component is a function named by a noun in PascalCase, in a file named in kebab-case. The type of its props is \`I<Component>Props\`.
- Take colors, spacing, sizes and fonts from design tokens. Do not write their literal values in a component.
- Write a Storybook story for every state the component has: the default one, each variant, disabled, loading, error, empty.
- Make the component usable from the keyboard and with a screen reader: semantic elements, labels, a visible focus.`
}
