export type TAgentSpecialization =
  /** The design of the interface: layouts, the design system and the user experience. */
  | 'ui'
  /** The client code: components, state, routing and calls to the server. */
  | 'frontend'
  /** The server code: the business logic, the API and the integrations. */
  | 'backend'
  /** The data: the schema, the queries, the indexes and the migrations. */
  | 'database'
  /** The environments: the deployment, the build and delivery pipelines and the cloud resources. */
  | 'infrastructure'

export type TAgentSpecializationInstructions = Readonly<Record<TAgentSpecialization, string>>
