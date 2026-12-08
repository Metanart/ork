import type { RequestContext } from '@mastra/core/request-context'

import type { TProjectRule } from './project-rule.types.js'

const PROJECT_RULES_KEY = 'projectRules'

export function setProjectRules(
  requestContext: RequestContext,
  rules: readonly TProjectRule[]
): void {
  if (rules.length === 0) {
    return
  }
  requestContext.set(PROJECT_RULES_KEY, rules.map((rule) => rule.text).join('\n\n'))
}

export function withProjectRules(
  instructions: string
): (context: { requestContext: RequestContext }) => string {
  return ({ requestContext }) => {
    const projectRules: unknown = requestContext.get(PROJECT_RULES_KEY)
    if (typeof projectRules !== 'string') {
      return instructions
    }
    return `${instructions}\n\nRules of the project:\n\n${projectRules}`
  }
}
