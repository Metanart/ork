import type { z } from 'zod'

import type { TAgentPipelineBuilderErrorProblem } from './agent-pipeline-builder-error.types.js'

const UNKNOWN_KEY_PROBLEM_MESSAGE = 'The key is not known here.'

function buildProblemPathPart(issuePathPart: PropertyKey): string | number {
  return typeof issuePathPart === 'symbol' ? String(issuePathPart) : issuePathPart
}

function buildProblemsOfIssue(issue: z.core.$ZodIssue): TAgentPipelineBuilderErrorProblem[] {
  const path = issue.path.map(buildProblemPathPart)

  if (issue.code === 'unrecognized_keys') {
    return issue.keys.map((unknownKey) => ({
      path: [...path, unknownKey],
      code: issue.code,
      message: UNKNOWN_KEY_PROBLEM_MESSAGE
    }))
  }

  if (issue.code === 'invalid_key') {
    return [{ path, code: issue.code, message: issue.issues[0]?.message ?? issue.message }]
  }

  return [{ path, code: issue.code, message: issue.message }]
}

export function buildErrorProblems(
  schemaIssues: readonly z.core.$ZodIssue[]
): TAgentPipelineBuilderErrorProblem[] {
  return schemaIssues.flatMap(buildProblemsOfIssue)
}
