import { roundSessionSchema, roundTaskSchema } from '@/rounds'

export const developedRoundTaskSchema = roundTaskSchema.extend({
  developerSession: roundSessionSchema
})
