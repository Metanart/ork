export type TDevelopAndReviewErrorCode =
  | 'CONTRACT_FILE_INVALID'
  | 'CONTRACT_FILE_MISSING'
  | 'DEVELOPER_RESULT_MISSING'
  | 'DEVELOPER_SESSION_LIMIT_REACHED'
  | 'DEVELOPER_SESSION_STOPPED'
  | 'REVIEWER_RESULT_MISSING'
  | 'REVIEWER_SESSION_STOPPED'

export type TDevelopAndReviewErrorDetails = Readonly<Record<string, string | number>>

export class DevelopAndReviewError extends Error {
  readonly code: TDevelopAndReviewErrorCode
  readonly details: TDevelopAndReviewErrorDetails

  constructor(
    code: TDevelopAndReviewErrorCode,
    message: string,
    details: TDevelopAndReviewErrorDetails
  ) {
    super(message)
    this.name = 'DevelopAndReviewError'
    this.code = code
    this.details = details
  }
}
