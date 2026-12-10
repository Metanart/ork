export type TAgentTool =
  /** Finishes a document of the session after checking it, so that it can no longer be changed. */
  | 'finish-document'
  /** Submits the verdict of a reviewer on finished findings, so that it can no longer be changed. */
  | 'submit-verdict'

export type TAgentToolDescriptions = Readonly<Record<TAgentTool, string>>

export type TAgentToolSchemaProperty =
  | { type: 'string'; description: string; enum: string[] }
  | { type: 'boolean'; description: string }
  | { type: 'array'; description: string; items: { type: 'string' } }

/** A contract in JSON Schema. Its lists are not read-only, unlike the other lists of a preset, so that the libraries that read JSON Schema take it as it is. */
export type TAgentToolSchema = {
  type: 'object'
  properties: Readonly<Record<string, TAgentToolSchemaProperty>>
  required: string[]
  additionalProperties: false
}

export type TAgentToolPreset = {
  name: TAgentTool
  description: string
  inputSchema: TAgentToolSchema
  outputSchema: TAgentToolSchema
}
