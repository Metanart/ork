import { roundSessionSchema, taskRoundsSchema } from '@/rounds'

export const designedTaskRoundsSchema = taskRoundsSchema.extend({
  architectSession: roundSessionSchema
})
