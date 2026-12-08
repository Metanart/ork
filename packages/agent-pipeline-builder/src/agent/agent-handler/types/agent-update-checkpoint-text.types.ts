export type TAgentUpdateCheckpointTexts = {
  readonly reminder: (parameters: { readonly handoverPath: string }) => string
}
