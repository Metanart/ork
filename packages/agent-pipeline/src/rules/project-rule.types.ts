export type TProjectRule = {
  readonly filePath: string
  readonly paths: readonly string[]
  readonly text: string
}

export type TProjectRulesErrorCode = 'RULES_DIRECTORY_MISSING' | 'RULE_FRONT_MATTER_INVALID'

export type TProjectRulesErrorDetails = Readonly<Record<string, string>>
