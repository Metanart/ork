export const DOMAIN_TAGS = {} as const

export const TEST_TYPE_TAGS = {} as const

export const TEST_RUN_TAGS = {
  REGRESSION: '@regression',
  SANITY: '@sanity'
} as const

export const TEST_WEIGHT_TAGS = {
  LIGHT: '@light',
  MEDIUM: '@medium',
  HEAVY: '@heavy'
} as const

type TValueOf<GObject> = GObject[keyof GObject]

export type TDomainTag = TValueOf<typeof DOMAIN_TAGS>
export type TTestTypeTag = TValueOf<typeof TEST_TYPE_TAGS>
export type TTestRunTag = TValueOf<typeof TEST_RUN_TAGS>
export type TTestWeightTag = TValueOf<typeof TEST_WEIGHT_TAGS>

export type TAnyTag = TDomainTag | TTestTypeTag | TTestRunTag | TTestWeightTag
