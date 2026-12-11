export type TKernelErrorCode =
  | 'INVALID_ID'
  | 'INVALID_MANIFEST'
  | 'INVALID_DEFINITION'
  | 'DUPLICATE_MODULE'
  | 'MISSING_DEPENDENCY'
  | 'DEPENDENCY_CYCLE'
  | 'KEY_NAMESPACE_MISMATCH'
  | 'SERVICE_NOT_FOUND'
  | 'DUPLICATE_SERVICE'
  | 'SERVICE_ACCESS_DENIED'
  | 'EXTENSION_POINT_NOT_FOUND'
  | 'DUPLICATE_EXTENSION_POINT'
  | 'EXTENSION_POINT_ACCESS_DENIED'
  | 'EVENT_ACCESS_DENIED'
  | 'INVALID_STATE'
  | 'LIFECYCLE_FAILED'
  | 'STOP_FAILED'
  | 'MODULE_SOURCE_FAILED'
  | 'DUPLICATE_CONTEXT_FIELD'
  | 'INVALID_CONTEXT_EXTENSION'

export interface IMissingDependency {
  readonly moduleId: string
  readonly dependencyId: string
}

export interface IStopFailure {
  readonly moduleId: string
  readonly cause: unknown
}

export interface IKernelErrorDetailsByCode {
  readonly DEPENDENCY_CYCLE: {
    readonly cyclePath: readonly string[]
  }
  readonly MISSING_DEPENDENCY: {
    readonly missingDependencies: readonly IMissingDependency[]
  }
  readonly STOP_FAILED: {
    readonly failures: readonly IStopFailure[]
  }
  readonly LIFECYCLE_FAILED: {
    readonly failures: readonly IStopFailure[]
  }
}

export type TKernelErrorDetails<GCode extends TKernelErrorCode> =
  GCode extends keyof IKernelErrorDetailsByCode ? IKernelErrorDetailsByCode[GCode] : undefined

interface IKernelErrorBaseOptions {
  readonly message: string
  readonly moduleId?: string | undefined
  readonly cause?: unknown
}

export type TKernelErrorOptions<GCode extends TKernelErrorCode> =
  GCode extends keyof IKernelErrorDetailsByCode
    ? IKernelErrorBaseOptions & { readonly details: IKernelErrorDetailsByCode[GCode] }
    : IKernelErrorBaseOptions & { readonly details?: never }

type TDetailsFreezersByCode = {
  readonly [GCode in keyof IKernelErrorDetailsByCode]: (
    details: IKernelErrorDetailsByCode[GCode]
  ) => IKernelErrorDetailsByCode[GCode]
}

function freezeCopies<GItem extends object>(items: readonly GItem[]): readonly GItem[] {
  return Object.freeze(items.map((item) => Object.freeze({ ...item })))
}

const detailsFreezersByCode: TDetailsFreezersByCode = {
  DEPENDENCY_CYCLE: (details) =>
    Object.freeze({ cyclePath: Object.freeze([...details.cyclePath]) }),
  MISSING_DEPENDENCY: (details) =>
    Object.freeze({ missingDependencies: freezeCopies(details.missingDependencies) }),
  STOP_FAILED: (details) => Object.freeze({ failures: freezeCopies(details.failures) }),
  LIFECYCLE_FAILED: (details) => Object.freeze({ failures: freezeCopies(details.failures) })
}

function freezeDetails<GCode extends keyof IKernelErrorDetailsByCode>(
  code: GCode,
  details: IKernelErrorDetailsByCode[GCode]
): IKernelErrorDetailsByCode[GCode] {
  return detailsFreezersByCode[code](details)
}

function hasDetails(code: TKernelErrorCode): code is keyof IKernelErrorDetailsByCode {
  return code in detailsFreezersByCode
}

const kernelErrorMark = Symbol.for('@metanart/kernel.KernelError')

export class KernelError<GCode extends TKernelErrorCode = TKernelErrorCode> extends Error {
  static {
    Object.defineProperty(this.prototype, kernelErrorMark, { value: true })
  }

  readonly code: GCode
  readonly moduleId: string | undefined
  readonly details: TKernelErrorDetails<GCode>

  constructor(code: GCode, options: TKernelErrorOptions<NoInfer<GCode>>) {
    super(options.message, 'cause' in options ? { cause: options.cause } : undefined)
    this.name = 'KernelError'
    this.code = code
    this.moduleId = options.moduleId
    this.details = (
      hasDetails(code)
        ? freezeDetails(code, options.details as IKernelErrorDetailsByCode[typeof code])
        : undefined
    ) as TKernelErrorDetails<GCode>
  }
}

function hasKernelErrorMark(error: unknown): error is KernelError {
  return typeof error === 'object' && error !== null && kernelErrorMark in error
}

export function isKernelError(error: unknown): error is KernelError
export function isKernelError<GCode extends TKernelErrorCode>(
  error: unknown,
  code: GCode
): error is KernelError<GCode>
export function isKernelError(error: unknown, code?: TKernelErrorCode): boolean {
  return hasKernelErrorMark(error) && (code === undefined || error.code === code)
}
