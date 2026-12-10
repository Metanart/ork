import { z } from 'zod'

export const limitMaximumSchema = z.int().positive().nullable()

export const limitThresholdRatioSchema = z.number().gt(0).lt(1)

export const limitUnitSchema = z.enum(['millisecond', 'token', 'microdollar', 'count'])

export const limitSettingMaximumSchema = z.int().nonnegative()

export const limitThresholdSchema = z.int().nonnegative()
