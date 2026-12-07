import { databaseDeveloperDefinition } from './definitions/database-developer.js'
import { databaseReviewerDefinition } from './definitions/database-reviewer.js'
import { logicDeveloperDefinition } from './definitions/logic-developer.js'
import { logicReviewerDefinition } from './definitions/logic-reviewer.js'
import { uiDeveloperDefinition } from './definitions/ui-developer.js'
import { uiReviewerDefinition } from './definitions/ui-reviewer.js'
import type { TAgentDefinitionMatrix } from './agent-definition.types.js'

export const AGENT_DEFINITIONS: TAgentDefinitionMatrix = {
  developer: {
    logic: logicDeveloperDefinition,
    ui: uiDeveloperDefinition,
    database: databaseDeveloperDefinition
  },
  reviewer: {
    logic: logicReviewerDefinition,
    ui: uiReviewerDefinition,
    database: databaseReviewerDefinition
  }
}
