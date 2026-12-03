export type TLogFields = Readonly<Record<string, unknown>>;

export interface ILogger {
  readonly debug: (message: string, fields?: TLogFields) => void;
  readonly info: (message: string, fields?: TLogFields) => void;
  readonly warn: (message: string, fields?: TLogFields) => void;
  readonly error: (message: string, fields?: TLogFields) => void;
}

export type TLogLevel = keyof ILogger;

declare const console: Readonly<Record<TLogLevel, (...values: unknown[]) => void>>;

export function createLogger(createMethod: (level: TLogLevel) => ILogger[TLogLevel]): ILogger {
  return Object.freeze({
    debug: createMethod("debug"),
    info: createMethod("info"),
    warn: createMethod("warn"),
    error: createMethod("error"),
  });
}

export function createConsoleLogger(): ILogger {
  return createLogger((level) => (message, fields) => {
    if (fields === undefined) {
      console[level](message);
    } else {
      console[level](message, fields);
    }
  });
}
