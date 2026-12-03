export type TLogFields = Readonly<Record<string, unknown>>;

export interface ILogger {
  readonly debug: (message: string, fields?: TLogFields) => void;
  readonly info: (message: string, fields?: TLogFields) => void;
  readonly warn: (message: string, fields?: TLogFields) => void;
  readonly error: (message: string, fields?: TLogFields) => void;
}

type TLogLevel = keyof ILogger;

declare const console: Readonly<Record<TLogLevel, (...values: unknown[]) => void>>;

function createConsoleMethod(level: TLogLevel): ILogger[TLogLevel] {
  return (message, fields) => {
    if (fields === undefined) {
      console[level](message);
    } else {
      console[level](message, fields);
    }
  };
}

export function createConsoleLogger(): ILogger {
  return Object.freeze({
    debug: createConsoleMethod("debug"),
    info: createConsoleMethod("info"),
    warn: createConsoleMethod("warn"),
    error: createConsoleMethod("error"),
  });
}
