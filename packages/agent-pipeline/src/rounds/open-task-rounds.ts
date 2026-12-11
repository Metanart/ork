import { openTaskFolder } from '@/tasks'

import type { TOpenTaskRoundsOptions, TTaskRounds } from './round.types.js'

export async function openTaskRounds({
  tasksDirectory,
  taskId,
  task,
  workDirectory
}: TOpenTaskRoundsOptions): Promise<TTaskRounds> {
  const { taskDirectory } = await openTaskFolder({ tasksDirectory, taskId, task })
  return {
    taskId,
    task,
    ...(workDirectory === undefined ? {} : { workDirectory }),
    taskDirectory,
    rounds: []
  }
}
