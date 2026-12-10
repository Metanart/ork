export type TCommonLimit =
  /** Time from the start of the scope. */
  | 'duration'
  /** Tokens of the scope, input and output together, cache reads and writes included. */
  | 'token-count'
  /** Money the scope spends, counted from its tokens at the price of the model and of the cache. */
  | 'cost'

export type TLimitUnit = 'millisecond' | 'token' | 'microdollar' | 'count'

export type TLimitSetting<GStopEffect extends string> = {
  /** A count reaches the maximum when it is equal to it or greater. The same holds for every threshold. */
  maximum: number
  unit: TLimitUnit
  stopEffect: GStopEffect
}

export type TLimitSettings<GLimit extends string, GStopEffect extends string> = Readonly<
  Record<GLimit, TLimitSetting<GStopEffect> | null>
>

export type TLimitSettingsBuildParameters<GLimit extends string, GStopEffect extends string> = {
  limits: readonly GLimit[]
  unitByLimit: Readonly<Record<GLimit, TLimitUnit>>
  defaultMaximums: Readonly<Record<GLimit, number | null>>
  defaultStopEffects: Readonly<Record<GLimit, GStopEffect>>
  customMaximums: Partial<Record<GLimit, number | null>>
  customStopEffects: Partial<Record<GLimit, GStopEffect>>
}

export type TLimitInstructionsResolveParameters<GLimit extends string> = {
  limits: readonly GLimit[]
  limitSettings: TLimitSettings<GLimit, string>
  defaultInstructions: Readonly<Record<GLimit, string | null>>
  customInstructions: Partial<Record<GLimit, string | null>>
}
