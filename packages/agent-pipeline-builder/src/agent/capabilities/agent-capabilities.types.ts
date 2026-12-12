export type TAgentCapability =
  /** Reads the files of the working directory and searches in them. */
  | 'read-files'
  /** Creates, changes and deletes the files of the working directory. */
  | 'write-files'
  /** Runs commands in the working directory. Without `write-files` the commands must leave its files as they are. */
  | 'run-commands'

export type TAgentCapabilityInstructions = Readonly<Record<TAgentCapability, string>>
