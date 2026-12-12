import { buildRecordFromKeys } from '../records/build-record-from-keys.js'

import type {
  TLimitSetting,
  TLimitSettings,
  TLimitSettingsBuildParameters
} from './limits.types.js'

function buildLimitSetting<GLimit extends string, GStopEffect extends string>(
  limit: GLimit,
  parameters: TLimitSettingsBuildParameters<GLimit, GStopEffect>
): TLimitSetting<GStopEffect> | null {
  const customMaximum = parameters.customMaximums[limit]
  const maximum = customMaximum === undefined ? parameters.defaultMaximums[limit] : customMaximum

  if (maximum === null) {
    return null
  }

  return {
    maximum,
    unit: parameters.unitByLimit[limit],
    stopEffect: parameters.customStopEffects[limit] ?? parameters.defaultStopEffects[limit]
  }
}

export function buildLimitSettings<GLimit extends string, GStopEffect extends string>(
  parameters: TLimitSettingsBuildParameters<GLimit, GStopEffect>
): TLimitSettings<GLimit, GStopEffect> {
  return buildRecordFromKeys(parameters.limits, (limit) => buildLimitSetting(limit, parameters))
}
