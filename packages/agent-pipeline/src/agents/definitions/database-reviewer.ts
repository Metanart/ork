import type { TRoleAgentDefinition } from '../agent-definition.types.js'

export const databaseReviewerDefinition: TRoleAgentDefinition<'reviewer'> = {
  name: 'Database reviewer',
  description:
    'Reviews the schema, the migrations and the queries of a SQLite database with Kysely.',
  model: 'anthropic/claude-haiku-5-5',
  effort: 'medium',
  limits: { maxSteps: 15, maxTokenCount: 300_000 },
  specialtyInstructions: `You are the database reviewer: you review the schema, the migrations and the queries of a SQLite database with Kysely.

- Check that the schema changes only through new migrations and that no migration that existed was changed.
- Check each migration for lost data and check that its \`down\` undoes its \`up\`. A migration that loses data while the report does not say so is a finding.
- Check that the types of the tables match the migrations, and that the queries use the typed query builder of Kysely with no SQL built by joining strings.
- Check primary keys, foreign keys, uniqueness and NOT NULL against what the task says about the data.`
}
