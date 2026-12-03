import type { ILogger, TLogFields } from "../logger/logger.js";

export function createModuleLogger(logger: ILogger, moduleId: string): ILogger {
  const withModuleId = (fields?: TLogFields): TLogFields => ({ ...fields, moduleId });
  return {
    debug: (message, fields) => {
      logger.debug(message, withModuleId(fields));
    },
    info: (message, fields) => {
      logger.info(message, withModuleId(fields));
    },
    warn: (message, fields) => {
      logger.warn(message, withModuleId(fields));
    },
    error: (message, fields) => {
      logger.error(message, withModuleId(fields));
    },
  };
}
