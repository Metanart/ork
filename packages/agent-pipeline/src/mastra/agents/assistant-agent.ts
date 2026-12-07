import { Agent } from '@mastra/core/agent'

export const assistantAgent = new Agent({
  id: 'assistant-agent',
  name: 'Assistant',
  instructions:
    'You answer questions about software development. Keep the answers short. When you are not sure, say so instead of guessing.',
  model: 'anthropic/claude-opus-5-5'
})
