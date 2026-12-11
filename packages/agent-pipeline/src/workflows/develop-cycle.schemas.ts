import { roundSessionSchema, taskRoundsSchema } from '@/rounds'

export const developedTaskRoundsSchema = taskRoundsSchema.extend({
  developerSession: roundSessionSchema
})
