import type { ILogger, TLogFields } from "../../src/logger/logger.js";

export type TLogLevel = keyof ILogger;

export interface ILogRecord {
  readonly level: TLogLevel;
  readonly message: string;
  readonly fields: TLogFields | undefined;
}

export interface IRecordingLogger {
  readonly logger: ILogger;
  readonly records: readonly ILogRecord[];
}

export function createRecordingLogger(): IRecordingLogger {
  const records: ILogRecord[] = [];
  const recordAt =
    (level: TLogLevel) =>
    (message: string, fields?: TLogFields): void => {
      records.push({ level, message, fields });
    };
  const logger: ILogger = {
    debug: recordAt("debug"),
    info: recordAt("info"),
    warn: recordAt("warn"),
    error: recordAt("error"),
  };
  return { logger, records };
}
