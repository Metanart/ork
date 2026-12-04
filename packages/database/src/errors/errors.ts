export type TDatabaseErrorCode =
  'INVALID_SETTINGS' | 'OPEN_FAILED' | 'MIGRATION_FAILED' | 'NOT_READY'

export interface IDatabaseErrorDetailsByCode {
  readonly OPEN_FAILED: {
    readonly path: string
  }
}

export type TDatabaseErrorDetails<GCode extends TDatabaseErrorCode> =
  GCode extends keyof IDatabaseErrorDetailsByCode ? IDatabaseErrorDetailsByCode[GCode] : undefined

interface IDatabaseErrorBaseOptions {
  readonly message: string
  readonly cause?: unknown
}

export type TDatabaseErrorOptions<GCode extends TDatabaseErrorCode> =
  GCode extends keyof IDatabaseErrorDetailsByCode
    ? IDatabaseErrorBaseOptions & { readonly details: IDatabaseErrorDetailsByCode[GCode] }
    : IDatabaseErrorBaseOptions & { readonly details?: never }

type TDetailsFreezersByCode = {
  readonly [GCode in keyof IDatabaseErrorDetailsByCode]: (
    details: IDatabaseErrorDetailsByCode[GCode]
  ) => IDatabaseErrorDetailsByCode[GCode]
}

const detailsFreezersByCode: TDetailsFreezersByCode = {
  OPEN_FAILED: (details) => Object.freeze({ path: details.path })
}

function freezeDetails<GCode extends keyof IDatabaseErrorDetailsByCode>(
  code: GCode,
  details: IDatabaseErrorDetailsByCode[GCode]
): IDatabaseErrorDetailsByCode[GCode] {
  return detailsFreezersByCode[code](details)
}

function hasDetails(code: TDatabaseErrorCode): code is keyof IDatabaseErrorDetailsByCode {
  return code in detailsFreezersByCode
}

export class DatabaseError<GCode extends TDatabaseErrorCode = TDatabaseErrorCode> extends Error {
  readonly code: GCode
  readonly details: TDatabaseErrorDetails<GCode>

  constructor(code: GCode, options: TDatabaseErrorOptions<NoInfer<GCode>>) {
    super(options.message, 'cause' in options ? { cause: options.cause } : undefined)
    this.name = 'DatabaseError'
    this.code = code
    this.details = (
      hasDetails(code)
        ? freezeDetails(code, options.details as IDatabaseErrorDetailsByCode[typeof code])
        : undefined
    ) as TDatabaseErrorDetails<GCode>
  }
}

export function isDatabaseError<GCode extends TDatabaseErrorCode>(
  error: unknown,
  code: GCode
): error is DatabaseError<GCode> {
  return error instanceof DatabaseError && error.code === code
}
