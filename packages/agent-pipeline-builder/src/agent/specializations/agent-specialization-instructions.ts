import type { TAgentSpecializationInstructions } from './agent-specializations.types.js'

export const DEFAULT_AGENT_SPECIALIZATION_INSTRUCTIONS = {
  ui: 'The design of the interface: layouts, the design system and the user experience.',
  frontend: 'The client code: components, state, routing and calls to the server.',
  backend: 'The server code: the business logic, the API and the integrations.',
  database: 'The data: the schema, the queries, the indexes and the migrations.',
  infrastructure:
    'The environments: the deployment, the build and delivery pipelines and the cloud resources.'
} as const satisfies TAgentSpecializationInstructions
