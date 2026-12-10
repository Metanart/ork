export type TAgentModelEffort = 'low' | 'medium' | 'high'

export type TAgentModelTier = 'strong' | 'balanced' | 'fast'

export type TAgentModelNameByTier<GModelName extends string = string> = Readonly<
  Partial<Record<TAgentModelTier, GModelName>>
>
